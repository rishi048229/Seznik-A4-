import { DynamoDBClient, TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import {
  BatchWriteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { beforeEach, describe, expect, it } from 'vitest';
import { DynamoRepo } from '../src/dynamo-repo';

const ddb = mockClient(DynamoDBDocumentClient);
const repo = new DynamoRepo(DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'ap-south-1' })), 'tbl');

const stored = {
  collection: 'documents' as const,
  id: 'a',
  rev: 2,
  seq: 5,
  updatedAt: 1,
  deleted: false,
  deviceId: 'd',
  size: 10,
  blobs: [],
  data: '{"x":1}',
};

beforeEach(() => ddb.reset());

describe('DynamoRepo', () => {
  it('writes the counter and the item in ONE transaction, guarded by the counter and the revision', async () => {
    ddb.on(TransactWriteCommand).resolves({});
    const ok = await repo.writeItem('u1', { item: stored, expectedCounter: 4, expectedRev: 1, itemCountDelta: 0, bytesDelta: 3 });
    expect(ok).toBe(true);
    const input = ddb.commandCalls(TransactWriteCommand)[0].args[0].input;
    const [counter, put] = input.TransactItems!;
    expect(counter.Update).toMatchObject({
      Key: { PK: 'USER#u1', SK: 'META#user' },
      ConditionExpression: '#c = :cur',
      ExpressionAttributeValues: { ':next': 5, ':cur': 4, ':ic': 0, ':bd': 3 },
    });
    expect(put.Put).toMatchObject({
      Item: { PK: 'USER#u1', SK: 'ITEM#documents#a', rev: 2, seq: 5, data: '{"x":1}' },
      ConditionExpression: 'rev = :er',
      ExpressionAttributeValues: { ':er': 1 },
    });
  });

  it('a new item must not exist yet; a lost race (cancelled transaction) returns false instead of throwing', async () => {
    ddb.on(TransactWriteCommand).rejects(new TransactionCanceledException({ message: 'x', $metadata: {} }));
    const ok = await repo.writeItem('u1', { item: { ...stored, rev: 1 }, expectedCounter: 4, expectedRev: null, itemCountDelta: 1, bytesDelta: 10 });
    expect(ok).toBe(false);
    expect(ddb.commandCalls(TransactWriteCommand)[0].args[0].input.TransactItems![1].Put!.ConditionExpression).toBe('attribute_not_exists(PK)');
  });

  it('other errors are not swallowed', async () => {
    ddb.on(TransactWriteCommand).rejects(new Error('ProvisionedThroughputExceeded'));
    await expect(repo.writeItem('u1', { item: stored, expectedCounter: 4, expectedRev: 1, itemCountDelta: 0, bytesDelta: 0 })).rejects.toThrow();
  });

  it('pulls from the bySeq index with a strongly consistent read, scoped to the user', async () => {
    ddb.on(QueryCommand).resolves({
      Items: [{ PK: 'USER#u1', SK: 'ITEM#documents#a', collection: 'documents', id: 'a', rev: 2, seq: 5, updatedAt: 1, deleted: false, deviceId: 'd', size: 10, blobs: [], data: '{"x":1}' }],
    });
    const r = await repo.queryBySeq('u1', 4, 100);
    const q = ddb.commandCalls(QueryCommand)[0].args[0].input;
    expect(q).toMatchObject({
      IndexName: 'bySeq',
      ConsistentRead: true,
      ScanIndexForward: true,
      KeyConditionExpression: 'PK = :pk AND #s > :after',
      ExpressionAttributeValues: { ':pk': 'USER#u1', ':after': 4 },
    });
    expect(r).toMatchObject({ hasMore: false, cursorSeq: 5 });
    expect(r.items[0]).toMatchObject({ id: 'a', seq: 5, data: '{"x":1}' });
  });

  it('adds a collection filter and keeps paging until the limit is filled', async () => {
    ddb
      .on(QueryCommand)
      .resolvesOnce({ Items: [], LastEvaluatedKey: { PK: 'USER#u1', SK: 'x', seq: 7 } })
      .resolvesOnce({ Items: [{ collection: 'designs', id: 'd', rev: 1, seq: 9, updatedAt: 1, deleted: false, deviceId: 'd', size: 1, blobs: [], data: '{}' }] });
    const r = await repo.queryBySeq('u1', 0, 100, ['designs']);
    const calls = ddb.commandCalls(QueryCommand);
    expect(calls).toHaveLength(2);
    expect(calls[0].args[0].input.FilterExpression).toBe('#col IN (:c0)');
    expect(calls[1].args[0].input.ExclusiveStartKey).toMatchObject({ seq: 7 });
    expect(r.items.map((i) => i.id)).toEqual(['d']);
    expect(r.hasMore).toBe(false);
  });

  it('reports hasMore and a resumable cursor when the page is full', async () => {
    ddb.on(QueryCommand).resolves({
      Items: [{ collection: 'documents', id: 'a', rev: 1, seq: 3, updatedAt: 1, deleted: false, deviceId: 'd', size: 1, blobs: [], data: '{}' }],
      LastEvaluatedKey: { PK: 'USER#u1', SK: 'x', seq: 3 },
    });
    const r = await repo.queryBySeq('u1', 0, 1);
    expect(r).toMatchObject({ hasMore: true, cursorSeq: 3 });
  });

  it('creates the meta row only if absent', async () => {
    ddb.on(GetCommand).resolvesOnce({}).resolves({ Item: { counter: 0, itemCount: 0, itemBytes: 0, blobBytes: 0, createdAt: 9 } });
    ddb.on(PutCommand).resolves({});
    const m = await repo.ensureMeta('u1', 9);
    expect(m.createdAt).toBe(9);
    expect(ddb.commandCalls(PutCommand)[0].args[0].input.ConditionExpression).toBe('attribute_not_exists(PK)');
    expect(ddb.commandCalls(GetCommand)[0].args[0].input.ConsistentRead).toBe(true);
  });

  it('registers a blob and adds its size to the usage in one transaction', async () => {
    ddb.on(TransactWriteCommand).resolves({});
    expect(await repo.putBlobIfAbsent('u1', { sha256: 'a'.repeat(64), size: 99, contentType: 'image/png', createdAt: 1 })).toBe(true);
    const [put, upd] = ddb.commandCalls(TransactWriteCommand)[0].args[0].input.TransactItems!;
    expect(put.Put).toMatchObject({ Item: { PK: 'USER#u1', SK: `BLOB#${'a'.repeat(64)}` }, ConditionExpression: 'attribute_not_exists(PK)' });
    expect(upd.Update).toMatchObject({ ExpressionAttributeValues: { ':s': 99 } });
  });

  it('rate-limit counters expire by TTL', async () => {
    ddb.on(UpdateCommand).resolves({ Attributes: { hits: 3 } });
    expect(await repo.bumpRate('u1', 'w', 100, 1_000_000)).toBe(3);
    expect(ddb.commandCalls(UpdateCommand)[0].args[0].input).toMatchObject({ Key: { PK: 'USER#u1', SK: 'RL#w#100' }, ExpressionAttributeValues: { ':ttl': 1300 } });
  });

  it('deleting a user removes every row of that user and nothing else', async () => {
    const rows = Array.from({ length: 60 }, (_, i) => ({ PK: 'USER#u1', SK: `ITEM#documents#${i}` }));
    ddb.on(QueryCommand).resolvesOnce({ Items: rows.slice(0, 30), LastEvaluatedKey: { PK: 'x' } }).resolvesOnce({ Items: rows.slice(30) });
    ddb.on(BatchWriteCommand).resolves({});
    await repo.deleteUser('u1');
    const writes = ddb.commandCalls(BatchWriteCommand);
    expect(writes.length).toBe(4);
    const keys = writes.flatMap((c) => (c.args[0].input.RequestItems!.tbl as { DeleteRequest: { Key: { PK: string } } }[]).map((r) => r.DeleteRequest.Key.PK));
    expect(keys).toHaveLength(60);
    expect(new Set(keys)).toEqual(new Set(['USER#u1']));
    for (const q of ddb.commandCalls(QueryCommand)) expect(q.args[0].input.ExpressionAttributeValues).toEqual({ ':pk': 'USER#u1' });
  });
});
