import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../../../core/api/apiClient';
import * as api from '../services/resumeService';
import { PERSONAL_FIELDS, SECTIONS, SECTION_KEYS, rowToValues, toFormState, toPayload, validateForm } from '../utils/resumeForm';

/**
 * Loads a resume into editable state and saves it back by diffing against what the server last returned:
 * deletes removed entries, creates new ones, patches changed ones, then applies the final order.
 */
export default function useResumeEditor(resumeId) {
  const [resume, setResume] = useState(null); // last server copy
  const [form, setForm] = useState(null); // editable copy
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const serverRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await api.getResume(resumeId);
      serverRef.current = r;
      setResume(r);
      setForm(toFormState(r));
      setDirty(false);
      setStatus('ready');
      return r;
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load this resume.'));
      setStatus('error');
      return null;
    }
  }, [resumeId]);

  useEffect(() => {
    setStatus('loading');
    load();
  }, [load]);

  const update = useCallback((patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
  }, []);
  const setPersonal = useCallback((name, value) => {
    setForm((f) => ({ ...f, personal: { ...f.personal, [name]: value } }));
    setDirty(true);
  }, []);
  const setSection = useCallback((key, entries) => {
    setForm((f) => ({ ...f, sections: { ...f.sections, [key]: entries } }));
    setDirty(true);
  }, []);

  /** Returns { ok: true } or { ok: false, errors: string[] }. */
  const save = useCallback(async () => {
    const problems = validateForm(form);
    if (problems.length) return { ok: false, errors: problems };

    setSaving(true);
    try {
      const server = serverRef.current;

      await api.updateResume(resumeId, {
        title: form.title.trim(),
        templateId: form.templateId,
        ...toPayload(PERSONAL_FIELDS, form.personal),
      });

      for (const key of SECTION_KEYS) {
        const fields = SECTIONS[key].fields;
        const serverRows = server[key] ?? [];
        const serverById = new Map(serverRows.map((row) => [row.id, row]));
        const entries = form.sections[key];

        // 1. removed entries
        const keepIds = new Set(entries.filter((e) => e.id).map((e) => e.id));
        for (const row of serverRows) if (!keepIds.has(row.id)) await api.deleteEntry(resumeId, key, row.id);

        // 2. created + changed entries
        let created = false;
        const finalIds = [];
        for (const entry of entries) {
          const payload = toPayload(fields, entry);
          if (!entry.id) {
            const row = await api.addEntry(resumeId, key, payload);
            finalIds.push(row.id);
            created = true;
          } else {
            const before = toPayload(fields, rowToValues(key, serverById.get(entry.id)));
            if (JSON.stringify(before) !== JSON.stringify(payload)) await api.updateEntry(resumeId, key, entry.id, payload);
            finalIds.push(entry.id);
          }
        }

        // 3. order
        const serverOrder = serverRows.filter((r) => keepIds.has(r.id)).map((r) => r.id);
        const orderChanged = finalIds.length !== serverOrder.length || finalIds.some((id, i) => id !== serverOrder[i]);
        if (finalIds.length > 1 && (created || orderChanged)) await api.reorderEntries(resumeId, key, finalIds);
      }

      await load();
      return { ok: true };
    } catch (err) {
      return { ok: false, errors: [getErrorMessage(err, 'Saving failed.')] };
    } finally {
      setSaving(false);
    }
  }, [form, resumeId, load]);

  return { resume, form, status, loadError, saving, dirty, update, setPersonal, setSection, save, reload: load };
}
