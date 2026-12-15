import { ConditionalCheckFailedException, TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import {
  BatchWriteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import type { BlobRecord, Collection, Meta, StoredItem } from './types';
import type { QueryResult, Repo, WriteItemArgs } from './repo';

type Row = Record<string, unknown>;

const pk = (user: string) => `USER#${user}`;
const itemSk = (collection: string, id: string) => `ITEM#${collection}#${id}`;
const META_SK = 'META#user';
const blobSk = (sha: string) => `BLOB#${sha}`;
const MAX_QUERY_PAGES = 10;

function toMeta(r: Row): Meta {
  return {
    counter: Number(r.counter ?? 0),
    itemCount: Number(r.itemCount ?? 0),
    itemBytes: Number(r.itemBytes ?? 0),
    blobBytes: Number(r.blobBytes ?? 0),
    createdAt: Number(r.createdAt ?? 0),
  };
}

function toItem(r: Row): StoredItem {
  return {
    collection: r.collection as Collection,
    id: r.id as string,
    rev: Number(r.rev),
    seq: Number(r.seq),
    updatedAt: Number(r.updatedAt),
    deleted: r.deleted === true,
    deviceId: r.deviceId as string,
    size: Number(r.size ?? 0),
    blobs: (r.blobs as string[] | undefined) ?? [],
    ...(typeof r.data === 'string' ? { data: r.data } : {}),
  };
}

function isCancelled(err: unknown): boolean {
  return err instanceof TransactionCanceledException || err instanceof ConditionalCheckFailedException;
}

/**
 * Table layout (single table):
 *   PK `USER#<sub>`, SK `META#user`            counter + usage totals
 *   PK `USER#<sub>`, SK `ITEM#<collection>#<id>` an item (has the numeric `seq` attribute)
 *   PK `USER#<sub>`, SK `BLOB#<sha256>`         a registered blob (size, type)
 *   PK `USER#<sub>`, SK `RL#<bucket>#<window>`  rate-limit counter (expires via `ttl`)
 * Local secondary index `bySeq` = PK + `seq`. Only items carry `seq`, so only they are indexed, and an
 * LSI can be read strongly consistently, which (with the counter) gives gap-free, in-order pulls.
 */
export class DynamoRepo implements Repo {
  constructor(private readonly db: DynamoDBDocumentClient, private readonly table: string) {}

  async getMeta(user: string): Promise<Meta | null> {
    const r = await this.db.send(new GetCommand({ TableName: this.table, Key: { PK: pk(user), SK: META_SK }, ConsistentRead: true }));
    return r.Item ? toMeta(r.Item) : null;
  }

  async ensureMeta(user: string, now: number): Promise<Meta> {
    const existing = await this.getMeta(user);
    if (existing) return existing;
    const fresh = { PK: pk(user), SK: META_SK, counter: 0, itemCount: 0, itemBytes: 0, blobBytes: 0, createdAt: now };
    try {
      await this.db.send(new PutCommand({ TableName: this.table, Item: fresh, ConditionExpression: 'attribute_not_exists(PK)' }));
    } catch (err) {
      if (!isCancelled(err)) throw err;
    }
    return (await this.getMeta(user)) ?? toMeta(fresh);
  }

  async getItem(user: string, collection: Collection, id: string): Promise<StoredItem | null> {
    const r = await this.db.send(new GetCommand({ TableName: this.table, Key: { PK: pk(user), SK: itemSk(collection, id) }, ConsistentRead: true }));
    return r.Item ? toItem(r.Item) : null;
  }

  async writeItem(user: string, a: WriteItemArgs): Promise<boolean> {
    const { item } = a;
    const row: Row = {
      PK: pk(user),
      SK: itemSk(item.collection, item.id),
      collection: item.collection,
      id: item.id,
      rev: item.rev,
      seq: item.seq,
      updatedAt: item.updatedAt,
      deleted: item.deleted,
      deviceId: item.deviceId,
      size: item.size,
      blobs: item.blobs,
      ...(item.data !== undefined ? { data: item.data } : {}),
    };
    try {
      await this.db.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: this.table,
                Key: { PK: pk(user), SK: META_SK },
                UpdateExpression: 'SET #c = :next, itemCount = itemCount + :ic, itemBytes = itemBytes + :bd',
                ConditionExpression: '#c = :cur',
                ExpressionAttributeNames: { '#c': 'counter' },
                ExpressionAttributeValues: { ':next': item.seq, ':cur': a.expectedCounter, ':ic': a.itemCountDelta, ':bd': a.bytesDelta },
              },
            },
            {
              Put: {
                TableName: this.table,
                Item: row,
                ...(a.expectedRev === null
                  ? { ConditionExpression: 'attribute_not_exists(PK)' }
                  : { ConditionExpression: 'rev = :er', ExpressionAttributeValues: { ':er': a.expectedRev } }),
              },
            },
          ],
        }),
      );
      return true;
    } catch (err) {
      if (isCancelled(err)) return false;
      throw err;
    }
  }

  async queryBySeq(user: string, afterSeq: number, limit: number, collections?: Collection[]): Promise<QueryResult> {
    const items: StoredItem[] = [];
    let startKey: Record<string, unknown> | undefined;
    let lastKeySeq: number | null = null;
    for (let page = 0; page < MAX_QUERY_PAGES; page += 1) {
      const names: Record<string, string> = { '#s': 'seq' };
      const values: Record<string, unknown> = { ':pk': pk(user), ':after': afterSeq };
      let filter: string | undefined;
      if (collections && collections.length) {
        names['#col'] = 'collection';
        filter = `#col IN (${collections.map((_, i) => `:c${i}`).join(', ')})`;
        collections.forEach((c, i) => (values[`:c${i}`] = c));
      }
      const r = await this.db.send(
        new QueryCommand({
          TableName: this.table,
          IndexName: 'bySeq',
          KeyConditionExpression: 'PK = :pk AND #s > :after',
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ...(filter ? { FilterExpression: filter } : {}),
          ConsistentRead: true,
          ScanIndexForward: true,
          Limit: limit - items.length,
          ...(startKey ? { ExclusiveStartKey: startKey } : {}),
        }),
      );
      for (const row of r.Items ?? []) items.push(toItem(row));
      startKey = r.LastEvaluatedKey;
      lastKeySeq = startKey ? Number(startKey.seq) : lastKeySeq;
      if (!startKey || items.length >= limit) break;
    }
    const lastItem = items.length ? items[items.length - 1].seq : null;
    return { items, cursorSeq: startKey ? lastKeySeq : lastItem, hasMore: startKey !== undefined };
  }

  async getBlob(user: string, sha256: string): Promise<BlobRecord | null> {
    const r = await this.db.send(new GetCommand({ TableName: this.table, Key: { PK: pk(user), SK: blobSk(sha256) }, ConsistentRead: true }));
    if (!r.Item) return null;
    return { sha256, size: Number(r.Item.size), contentType: r.Item.contentType as BlobRecord['contentType'], createdAt: Number(r.Item.createdAt) };
  }

  async putBlobIfAbsent(user: string, rec: BlobRecord): Promise<boolean> {
    try {
      await this.db.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.table,
                Item: { PK: pk(user), SK: blobSk(rec.sha256), size: rec.size, contentType: rec.contentType, createdAt: rec.createdAt },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              Update: {
                TableName: this.table,
                Key: { PK: pk(user), SK: META_SK },
                UpdateExpression: 'SET blobBytes = blobBytes + :s',
                ConditionExpression: 'attribute_exists(PK)',
                ExpressionAttributeValues: { ':s': rec.size },
              },
            },
          ],
        }),
      );
      return true;
    } catch (err) {
      if (isCancelled(err)) return false;
      throw err;
    }
  }

  async bumpRate(user: string, bucket: string, window: number, now: number): Promise<number> {
    const r = await this.db.send(
      new UpdateCommand({
        TableName: this.table,
        Key: { PK: pk(user), SK: `RL#${bucket}#${window}` },
        UpdateExpression: 'ADD hits :one SET #ttl = :ttl',
        ExpressionAttributeNames: { '#ttl': 'ttl' },
        ExpressionAttributeValues: { ':one': 1, ':ttl': Math.floor(now / 1000) + 300 },
        ReturnValues: 'UPDATED_NEW',
      }),
    );
    return Number(r.Attributes?.hits ?? 1);
  }

  async deleteUser(user: string): Promise<void> {
    let startKey: Record<string, unknown> | undefined;
    do {
      const r = await this.db.send(
        new QueryCommand({
          TableName: this.table,
          KeyConditionExpression: 'PK = :pk',
          ExpressionAttributeValues: { ':pk': pk(user) },
          ProjectionExpression: 'PK, SK',
          ConsistentRead: true,
          ...(startKey ? { ExclusiveStartKey: startKey } : {}),
        }),
      );
      const keys = (r.Items ?? []).map((i) => ({ PK: i.PK as string, SK: i.SK as string }));
      for (let i = 0; i < keys.length; i += 25) {
        let pending: Record<string, unknown>[] = keys.slice(i, i + 25).map((Key) => ({ DeleteRequest: { Key } }));
        for (let attempt = 0; pending.length > 0 && attempt < 8; attempt += 1) {
          const out = await this.db.send(new BatchWriteCommand({ RequestItems: { [this.table]: pending as never } }));
          pending = (out.UnprocessedItems?.[this.table] as Record<string, unknown>[] | undefined) ?? [];
          if (pending.length) await new Promise((res) => setTimeout(res, 50 * 2 ** attempt));
        }
        if (pending.length) throw new Error('could not delete all rows');
      }
      startKey = r.LastEvaluatedKey;
    } while (startKey);
  }
}

export { DynamoDBDocumentClient };
