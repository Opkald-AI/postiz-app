'use client';

import { FC, useCallback, useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Button } from '@gitroom/react/form/button';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { MarkdownPreview } from '@gitroom/frontend/components/docs/markdown.preview';

interface DocListItem {
  id: string;
  title: string;
  master: boolean;
  updatedAt: string;
}

interface Doc extends DocListItem {
  content: string;
}

const useDocs = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await (await fetch('/documents')).json()) as DocListItem[];
  }, []);
  return useSWR('documents', load);
};

const useDoc = (id?: string) => {
  const fetch = useFetch();
  const load = useCallback(async (key: string) => {
    const res = await fetch(`/${key}`);
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as Doc;
  }, []);
  return useSWR(id ? `documents/${id}` : null, load, {
    revalidateOnFocus: false,
  });
};

const StarIcon: FC<{ filled?: boolean }> = ({ filled }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinejoin="round"
  >
    <path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z" />
  </svg>
);

export const DocsComponent = () => {
  const t = useT();
  const fetch = useFetch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const toaster = useToaster();
  const { data: docs, isLoading, mutate } = useDocs();
  const [dirty, setDirty] = useState(false);
  const selectedId =
    searchParams.get('id') ||
    docs?.find((d) => d.master)?.id ||
    docs?.[0]?.id;

  const select = useCallback(
    async (id?: string) => {
      if (
        dirty &&
        !(await deleteDialog(
          t(
            'docs_unsaved_changes',
            'You have unsaved changes. Leave this doc without saving?'
          ),
          t('docs_leave', 'Leave')
        ))
      ) {
        return;
      }
      setDirty(false);
      router.replace(id ? `/docs?id=${id}` : '/docs');
    },
    [dirty]
  );

  const createDoc = useCallback(async () => {
    const isFirst = !docs?.length;
    const res = await fetch('/documents', {
      method: 'POST',
      body: JSON.stringify({
        title: isFirst
          ? t('docs_master_title', 'Master doc')
          : t('docs_untitled', 'Untitled'),
        content: '',
        master: isFirst,
      }),
    });
    if (!res.ok) {
      toaster.show(t('docs_create_failed', 'Could not create the doc'), 'warning');
      return;
    }
    const { id } = await res.json();
    await mutate();
    select(id);
  }, [docs, select]);

  if (isLoading) {
    return <LoadingComponent />;
  }

  return (
    <div className="bg-newBgColorInner p-[20px] flex flex-1 gap-[20px] mobile:flex-col min-h-0">
      <div className="w-[260px] mobile:w-full flex flex-col gap-[12px] shrink-0">
        <div className="flex items-center justify-between">
          <div className="text-[20px] font-[600]">{t('docs', 'Docs')}</div>
          <Button className="rounded-[8px] h-[34px] px-[14px]" onClick={createDoc}>
            {t('docs_new', 'New doc')}
          </Button>
        </div>
        <div className="text-[13px] text-textItemBlur">
          {t(
            'docs_description',
            'Write your main thoughts and patterns in Markdown. The master doc comes first.'
          )}
        </div>
        <div className="flex flex-col gap-[4px]">
          {docs?.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => select(doc.id)}
              className={clsx(
                'flex items-center gap-[8px] text-start px-[12px] py-[9px] rounded-[8px] text-[14px] transition-colors',
                doc.id === selectedId
                  ? 'bg-boxFocused text-newTextColor'
                  : 'hover:bg-boxFocused/60 text-textItemBlur hover:text-newTextColor'
              )}
            >
              <span
                className={clsx(
                  'shrink-0',
                  doc.master ? 'text-btnPrimary' : 'opacity-0'
                )}
                aria-label={doc.master ? t('docs_master', 'Master doc') : undefined}
              >
                <StarIcon filled />
              </span>
              <span className="truncate">{doc.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        {selectedId ? (
          <DocEditor
            key={selectedId}
            id={selectedId}
            onDirtyChange={setDirty}
            onSaved={() => mutate()}
            onDeleted={async () => {
              setDirty(false);
              await mutate();
              router.replace('/docs');
              toaster.show(t('docs_deleted', 'Doc deleted'), 'success');
            }}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-[12px] text-textItemBlur">
            <div>{t('docs_empty', 'No docs yet.')}</div>
            <Button className="rounded-[8px]" onClick={createDoc}>
              {t('docs_create_master', 'Create the master doc')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

const DocEditor: FC<{
  id: string;
  onDirtyChange: (dirty: boolean) => void;
  onSaved: () => void;
  onDeleted: () => void;
}> = ({ id, onDirtyChange, onSaved, onDeleted }) => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { data: doc, isLoading, mutate } = useDoc(id);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [master, setMaster] = useState(false);
  const [mode, setMode] = useState<'edit' | 'preview'>('preview');
  const [saving, setSaving] = useState(false);
  // the form takes the server values once; a save must not reset the text
  // or the mode, or keystrokes typed during the request are lost
  const loaded = useRef(false);

  useEffect(() => {
    if (!doc || loaded.current) {
      return;
    }
    loaded.current = true;
    setTitle(doc.title);
    setContent(doc.content);
    setMaster(doc.master);
    setMode(doc.content ? 'preview' : 'edit');
  }, [doc]);

  const dirty =
    !!doc &&
    (title !== doc.title || content !== doc.content || master !== doc.master);

  useEffect(() => {
    onDirtyChange(dirty);
    if (!dirty) {
      return;
    }
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const save = useCallback(async () => {
    if (!title.trim()) {
      toaster.show(t('docs_title_required', 'The doc needs a title'), 'warning');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/documents/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: title.trim(), content, master }),
      });
      if (!res.ok) {
        toaster.show(t('docs_save_failed', 'Could not save the doc'), 'warning');
        return;
      }
      await mutate();
      onSaved();
      toaster.show(t('docs_saved', 'Doc saved'), 'success');
    } finally {
      setSaving(false);
    }
  }, [id, title, content, master]);

  const remove = useCallback(async () => {
    if (
      !(await deleteDialog(
        t('docs_delete_confirm', 'Delete "{{name}}"?', { name: doc?.title })
      ))
    ) {
      return;
    }
    const res = await fetch(`/documents/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      toaster.show(t('docs_delete_failed', 'Could not delete the doc'), 'warning');
      return;
    }
    onDeleted();
  }, [id, doc]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirty && !saving) {
          save();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dirty, saving, save]);

  if (isLoading) {
    return <LoadingComponent />;
  }

  if (!doc) {
    return (
      <div className="flex-1 flex items-center justify-center text-textItemBlur">
        {t('docs_not_found', 'This doc does not exist anymore.')}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-[12px] min-h-0">
      <div className="flex items-center gap-[12px] mobile:flex-wrap">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          aria-label={t('docs_title', 'Title')}
          className="flex-1 min-w-[200px] bg-transparent text-[20px] font-[600] outline-none border-b border-transparent focus:border-newTableBorder py-[4px]"
        />
        <label className="flex items-center gap-[6px] text-[13px] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={master}
            onChange={(e) => setMaster(e.target.checked)}
          />
          {t('docs_master', 'Master doc')}
        </label>
        <div className="flex rounded-[8px] border border-newTableBorder overflow-hidden text-[13px]">
          {(['edit', 'preview'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={clsx(
                'px-[12px] h-[32px]',
                mode === m ? 'bg-boxFocused text-newTextColor' : 'text-textItemBlur'
              )}
            >
              {m === 'edit' ? t('docs_edit', 'Edit') : t('docs_preview', 'Preview')}
            </button>
          ))}
        </div>
        <Button
          className="rounded-[8px] h-[34px] px-[16px]"
          onClick={save}
          loading={saving}
          disabled={!dirty}
        >
          {t('save', 'Save')}
        </Button>
        <Button
          secondary={true}
          className="rounded-[8px] h-[34px] px-[16px]"
          onClick={remove}
        >
          {t('delete', 'Delete')}
        </Button>
      </div>
      {mode === 'edit' ? (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t(
            'docs_placeholder',
            '# Heading\n\nWrite in Markdown: **bold**, *italic*, - lists, > quotes, [links](https://...)'
          )}
          aria-label={t('docs_content', 'Content')}
          className="flex-1 min-h-[420px] w-full rounded-[8px] border border-newTableBorder bg-newBgColor px-[16px] py-[14px] text-[14px] leading-[1.6] font-mono outline-none focus:border-newTextColor/60 resize-none"
        />
      ) : (
        <div
          className="flex-1 min-h-[420px] overflow-y-auto rounded-[8px] border border-newTableBorder bg-newBgColor px-[24px] py-[20px] cursor-text"
          onDoubleClick={() => setMode('edit')}
        >
          {content ? (
            <MarkdownPreview content={content} />
          ) : (
            <div className="text-textItemBlur">
              {t('docs_empty_doc', 'This doc is empty. Double-click to write.')}
            </div>
          )}
        </div>
      )}
      <div className="text-[12px] text-textItemBlur">
        {dirty
          ? t('docs_unsaved', 'Unsaved changes (Ctrl+S saves)')
          : t('docs_last_saved', 'Saved {{date}}', {
              date: new Date(doc.updatedAt).toLocaleString(),
            })}
      </div>
    </div>
  );
};
