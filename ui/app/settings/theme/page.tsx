"use client";

import { useState, useEffect } from 'react';
import { apiFetch } from '../../../lib/api';

interface ThemeColors {
  primary: string;
  secondary: string;
  success: string;
  error: string;
}

export default function ThemeSettingsPage() {
  const defaultTheme: ThemeColors = {
    primary: '#8A2BE2',
    secondary: '#00FFFF',
    success: '#39FF14',
    error: '#E0115F',
  };
  const [colors, setColors] = useState<ThemeColors>(defaultTheme);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    // Load from localStorage if present
    try {
      const stored = localStorage.getItem('ui_theme');
      if (stored) {
        const parsed = JSON.parse(stored);
        setColors((c) => ({ ...c, ...parsed }));
        applyTheme(parsed);
      }
    } catch {}
  }, []);
  const applyTheme = (vals: Partial<ThemeColors>) => {
    const root = document.documentElement;
    if (vals.primary) root.style.setProperty('--color-accent-primary', vals.primary);
    if (vals.secondary) root.style.setProperty('--color-accent-secondary', vals.secondary);
    if (vals.success) root.style.setProperty('--color-accent-success', vals.success);
    if (vals.error) root.style.setProperty('--color-accent-error', vals.error);
  };
  const handleChange = (key: keyof ThemeColors, value: string) => {
    const newColors = { ...colors, [key]: value } as ThemeColors;
    setColors(newColors);
    applyTheme({ [key]: value });
  };
  const saveTheme = async () => {
    setSaving(true);
    try {
      await apiFetch('/settings/theme', {
        method: 'POST',
        body: JSON.stringify(colors),
      });
      localStorage.setItem('ui_theme', JSON.stringify(colors));
      alert('Theme saved');
    } catch (err: any) {
      alert(err?.message ?? 'Error saving theme');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="p-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-4">Theme Editor</h1>
      <div className="space-y-4">
        {(['primary', 'secondary', 'success', 'error'] as (keyof ThemeColors)[]).map((key) => (
          <div key={key} className="flex items-center justify-between">
            <label className="capitalize mr-4" htmlFor={key}>{key}</label>
            <input
              type="color"
              id={key}
              value={colors[key]}
              onChange={(e) => handleChange(key, e.target.value)}
              className="h-8 w-16 border-none"
            />
            <span className="font-mono text-xs ml-2">{colors[key]}</span>
          </div>
        ))}
      </div>
      <button
        className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded"
        onClick={saveTheme}
        disabled={saving}
      >
        {saving ? 'Saving…' : 'Save Theme'}
      </button>
      <div className="mt-6 p-4 border border-gray-700 rounded bg-gray-800">
        <h2 className="text-lg font-semibold mb-2">Preview</h2>
        <button className="px-3 py-1 rounded mr-2" style={{ backgroundColor: colors.primary, color: '#fff' }}>Primary</button>
        <button className="px-3 py-1 rounded mr-2" style={{ backgroundColor: colors.secondary, color: '#000' }}>Secondary</button>
        <button className="px-3 py-1 rounded mr-2" style={{ backgroundColor: colors.success, color: '#000' }}>Success</button>
        <button className="px-3 py-1 rounded" style={{ backgroundColor: colors.error, color: '#fff' }}>Error</button>
      </div>
    </div>
  );
}