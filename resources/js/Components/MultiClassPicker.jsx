import React, { useEffect, useState } from 'react';
import { LEVELS, classLevel } from '../format';

const selectClass = 'w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:border-[#1b6d39] focus:outline-none focus:ring-1 focus:ring-[#1b6d39] text-sm font-medium disabled:opacity-60';

// Pilih Level dulu, lalu centang satu atau beberapa kelas di level itu (ada "Pilih semua").
// Dibatasi satu level karena soal AI disusun untuk tingkat kelas tertentu.
// `value` = array id kelas.
export default function MultiClassPicker({ classes = [], value = [], onChange, disabled = false }) {
    const selectedIds = value.map(String);
    const firstSelected = classes.find(c => selectedIds.includes(String(c.id)));
    const [level, setLevel] = useState(firstSelected ? classLevel(firstSelected) : '');

    useEffect(() => {
        if (firstSelected) setLevel(classLevel(firstSelected));
    }, [firstSelected?.id]);

    const options = classes
        .filter(c => classLevel(c) === level)
        .sort((a, b) => String(a.name).localeCompare(String(b.name), 'id', { numeric: true }));
    const allChecked = options.length > 0 && options.every(c => selectedIds.includes(String(c.id)));

    const toggle = (id) => {
        const key = String(id);
        onChange(selectedIds.includes(key)
            ? value.filter(v => String(v) !== key)
            : [...value, id]);
    };

    const toggleAll = () => onChange(allChecked ? [] : options.map(c => c.id));

    return (
        <div className="space-y-3">
            <select
                aria-label="Level"
                value={level}
                disabled={disabled}
                required
                onChange={(e) => { setLevel(e.target.value); onChange([]); }}
                className={selectClass}
            >
                <option value="">-- Level --</option>
                {LEVELS.map(l => <option key={l} value={l}>Level {l}</option>)}
            </select>

            {level && (
                options.length === 0 ? (
                    <p className="text-xs text-gray-500">Belum ada kelas di level ini.</p>
                ) : (
                    <div className="border border-gray-200 rounded-xl p-3">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-900 pb-2 mb-2 border-b border-gray-100 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={allChecked}
                                disabled={disabled}
                                onChange={toggleAll}
                                className="h-4 w-4 accent-[#1b6d39]"
                            />
                            Pilih semua kelas {level}
                            <span className="ml-auto text-xs font-normal text-gray-500">{selectedIds.length} dipilih</span>
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                            {options.map(c => (
                                <label key={c.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer ${selectedIds.includes(String(c.id)) ? 'border-[#1b6d39] bg-green-50/50 text-gray-900' : 'border-gray-200 text-gray-700'}`}>
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(String(c.id))}
                                        disabled={disabled}
                                        onChange={() => toggle(c.id)}
                                        className="h-4 w-4 accent-[#1b6d39]"
                                    />
                                    {c.name}
                                </label>
                            ))}
                        </div>
                    </div>
                )
            )}
        </div>
    );
}
