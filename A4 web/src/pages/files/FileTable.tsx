/** Cloud files as rows, for people with many of them: name, size and the day they were added. */
import { useEffect, useRef, useState } from 'react';

import type { CloudFile } from '@/lib/cloud-files';
import { FileIcon } from '~/components/FileIcon';
import { columnsFor, DataTable } from '~/components/table/DataTable';

const NEWEST = [{ id: 'addedAt', desc: true }];
const SMALL = ['size', 'addedAt'];
const col = columnsFor<CloudFile>();

export function FileTable({ files, openId, onOpen, sizeText, day }: { files: CloudFile[]; openId: string | null; onOpen: (id: string) => void; sizeText: (bytes: number) => string; day: (at: number) => string }) {
  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  });
  const [columns] = useState(() =>
    col.columns([
      col.accessor('name', {
        header: 'Name',
        sortFn: 'text',
        cell: ({ row: { original: file } }) => (
          <button type="button" className="dt-main" title={file.name} onClick={() => open.current(file.id)}>
            <FileIcon name={file.name} type={file.type} size={34} />
            <span>
              <b>{file.name}</b>
              <small>
                {sizeText(file.size)} · {day(file.addedAt)}
              </small>
            </span>
          </button>
        ),
      }),
      col.accessor('size', { header: 'Size', sortDescFirst: true, cell: ({ row }) => sizeText(row.original.size) }),
      col.accessor('addedAt', { header: 'Added', sortDescFirst: true, cell: ({ row }) => day(row.original.addedAt) }),
    ]),
  );
  return <DataTable label="Files" data={files} columns={columns} sort={NEWEST} hideSmall={SMALL} isOn={(file) => file.id === openId} />;
}
