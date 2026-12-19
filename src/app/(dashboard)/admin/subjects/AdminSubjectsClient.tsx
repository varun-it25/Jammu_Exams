'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

interface CollegeItem {
    _id?: string
    code: string
    uni_code?: string
    name: string
    nic_name?: string
    location?: string
}

interface UniversityItem {
    _id?: string
    code: string
    name: string
    nic_name?: string
    established_at?: number
    location?: string
}

interface SubjectItem {
    _id?: string
    code: string
    col_code: string
    uni_code?: string
    deg_type: string
    deg_name: string
    name: string
    nic_name: string
    included: Record<string, boolean>
}

interface SubjectsProps {
    apiBaseUrl?: string
}

const DEG_TYPES = ['UG', 'PG'] as const
const DEG_NAMES = ['BA', 'BCOM', 'BCA', 'BSC', 'BBA', 'MCA', 'MCOM', 'MA', 'MSC', 'MCMP', 'DYD', 'COMMON']
const INCLUDED_KEYS = ['major', 'minor', 'sec', 'voc', 'md', 'vac'] as const

const createInitialIncluded = () => ({
    major: false,
    minor: false,
    sec: false,
    voc: false,
    md: false,
    vac: false
})

const createInitialFormState = (defaultColCode = '', defaultUniCode = '') => ({
    col_code: defaultColCode,
    uni_code: defaultUniCode,
    deg_type: 'PG',
    deg_name: 'MCA',
    name: '',
    nic_name: '',
    included: createInitialIncluded()
})

type FormState = ReturnType<typeof createInitialFormState>

function getSubjectKey(subject: SubjectItem): string {
    return subject._id || subject.code
}

function extractList<T>(data: any, keys: string[]): T[] {
    if (Array.isArray(data)) return data
    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key]
    }
    return []
}

const Subjects = ({ apiBaseUrl = '' }: SubjectsProps) => {
    const base = apiBaseUrl.replace(/\/+$/, '')
    const subjectsUrl = `${base}/api/subjects`
    const createSubjectUrl = `${base}/api/subjects/create`
    const collegesUrl = `${base}/api/colleges`
    const universitiesUrl = `${base}/api/universities`

    const [subjects, setSubjects] = useState<SubjectItem[]>([])
    const [colleges, setColleges] = useState<CollegeItem[]>([])
    const [universities, setUniversities] = useState<UniversityItem[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Filters
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedUniversity, setSelectedUniversity] = useState('')
    const [selectedCollege, setSelectedCollege] = useState('')
    const [selectedDegType, setSelectedDegType] = useState('')
    const [selectedDegName, setSelectedDegName] = useState('')

    // Create / Edit Subject Modal state
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null)
    const [formData, setFormData] = useState<FormState>(() => createInitialFormState())
    const [submitting, setSubmitting] = useState(false)
    const [deletingKey, setDeletingKey] = useState('')
    const [formError, setFormError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const fetchData = useCallback(async () => {
        setLoading(true)
        setError('')
        try {
            const [subjectsRes, collegesRes, universitiesRes] = await Promise.all([
                fetch(subjectsUrl, { cache: 'no-store' }),
                fetch(collegesUrl, { cache: 'no-store' }),
                fetch(universitiesUrl, { cache: 'no-store' })
            ])

            const subjectsData = await subjectsRes.json().catch(() => ({})) as any
            const collegesData = await collegesRes.json().catch(() => ({})) as any
            const universitiesData = await universitiesRes.json().catch(() => ({})) as any

            if (!subjectsRes.ok) {
                throw new Error(subjectsData?.error || subjectsData?.message || 'Failed to load subjects.')
            }
            if (!collegesRes.ok && collegesRes.status !== 404) {
                throw new Error(collegesData?.error || collegesData?.message || 'Failed to load colleges.')
            }
            if (!universitiesRes.ok && universitiesRes.status !== 404) {
                throw new Error(universitiesData?.error || universitiesData?.message || 'Failed to load universities.')
            }

            const subList = extractList<SubjectItem>(subjectsData, ['subjects', 'data'])
            const colList = extractList<CollegeItem>(collegesData, ['colleges', 'data'])
            const uniList = extractList<UniversityItem>(universitiesData, ['universities', 'data'])

            setSubjects(subList)
            setColleges(colList)
            setUniversities(uniList)

            const defaultCol = colList[0]
            const defaultUni =
                defaultCol?.uni_code ||
                uniList[0]?.code ||
                subList[0]?.uni_code ||
                ''

            setFormData((prev) => ({
                ...prev,
                col_code: prev.col_code || defaultCol?.code || '',
                uni_code: prev.uni_code || defaultUni
            }))
        } catch (err: any) {
            setError(err?.message || 'Something went wrong while fetching data.')
        } finally {
            setLoading(false)
        }
    }, [subjectsUrl, collegesUrl, universitiesUrl])

    useEffect(() => {
        void fetchData()
    }, [fetchData])

    const closeModal = useCallback(() => {
        setIsModalOpen(false)
        setEditingSubject(null)
        setFormError('')
    }, [])

    // Close modal on Escape key
    useEffect(() => {
        if (!isModalOpen) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeModal()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [isModalOpen, closeModal])

    const collegeMap = useMemo(() => {
        const map: Record<string, CollegeItem> = {}
        for (const col of colleges) {
            map[col.code] = col
        }
        return map
    }, [colleges])

    const universityMap = useMemo(() => {
        const map: Record<string, UniversityItem> = {}
        for (const uni of universities) {
            map[uni.code] = uni
        }
        return map
    }, [universities])

    const collegesForFilter = useMemo(() => {
        if (!selectedUniversity) return colleges
        return colleges.filter((col) => col.uni_code === selectedUniversity)
    }, [colleges, selectedUniversity])

    const collegesForModal = useMemo(() => {
        if (!formData.uni_code) return colleges
        const matching = colleges.filter((col) => col.uni_code === formData.uni_code)
        return matching.length > 0 ? matching : colleges
    }, [colleges, formData.uni_code])

    const hasActiveFilters = Boolean(
        searchQuery.trim() ||
        selectedUniversity ||
        selectedCollege ||
        selectedDegType ||
        selectedDegName
    )

    const clearFilters = () => {
        setSearchQuery('')
        setSelectedUniversity('')
        setSelectedCollege('')
        setSelectedDegType('')
        setSelectedDegName('')
    }

    const filteredSubjects = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return subjects.filter((sub) => {
            const col = collegeMap[sub.col_code]
            const effectiveUniCode = sub.uni_code || col?.uni_code || ''
            const uni = universityMap[effectiveUniCode]

            const matchesUniversity =
                !selectedUniversity || effectiveUniCode === selectedUniversity
            const matchesCollege = !selectedCollege || sub.col_code === selectedCollege
            const matchesDegType = !selectedDegType || sub.deg_type === selectedDegType
            const matchesDegName = !selectedDegName || sub.deg_name === selectedDegName
            const matchesQuery =
                !q ||
                sub.name?.toLowerCase().includes(q) ||
                sub.nic_name?.toLowerCase().includes(q) ||
                sub.code?.toLowerCase().includes(q) ||
                sub.col_code?.toLowerCase().includes(q) ||
                effectiveUniCode.toLowerCase().includes(q) ||
                sub.deg_name?.toLowerCase().includes(q) ||
                col?.name?.toLowerCase().includes(q) ||
                col?.nic_name?.toLowerCase().includes(q) ||
                uni?.name?.toLowerCase().includes(q) ||
                uni?.nic_name?.toLowerCase().includes(q)

            return (
                matchesUniversity &&
                matchesCollege &&
                matchesDegType &&
                matchesDegName &&
                matchesQuery
            )
        })
    }, [
        subjects,
        collegeMap,
        universityMap,
        selectedUniversity,
        selectedCollege,
        selectedDegType,
        selectedDegName,
        searchQuery
    ])

    const openCreateModal = () => {
        const firstCol = colleges[0]
        const firstUniCode = firstCol?.uni_code || universities[0]?.code || subjects[0]?.uni_code || ''
        setEditingSubject(null)
        setFormError('')
        setFormData(createInitialFormState(firstCol?.code || '', firstUniCode))
        setIsModalOpen(true)
    }

    const openEditModal = (subject: SubjectItem) => {
        const matchedCol = collegeMap[subject.col_code]
        setEditingSubject(subject)
        setFormError('')
        setFormData({
            col_code: subject.col_code || colleges[0]?.code || '',
            uni_code: subject.uni_code || matchedCol?.uni_code || universities[0]?.code || '',
            deg_type: subject.deg_type || 'UG',
            deg_name: subject.deg_name || 'BCA',
            name: subject.name || '',
            nic_name: subject.nic_name || '',
            included: {
                ...createInitialIncluded(),
                ...(subject.included || {})
            }
        })
        setIsModalOpen(true)
    }

    const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        setFormData((prev) => {
            if (name === 'col_code') {
                const matchedCol = collegeMap[value]
                return {
                    ...prev,
                    col_code: value,
                    uni_code: matchedCol?.uni_code || prev.uni_code
                }
            }
            if (name === 'uni_code') {
                const currentCol = collegeMap[prev.col_code]
                const nextCol =
                    currentCol && currentCol.uni_code === value
                        ? currentCol
                        : colleges.find((col) => col.uni_code === value)
                return {
                    ...prev,
                    uni_code: value,
                    col_code: nextCol?.code || ''
                }
            }
            return { ...prev, [name]: value }
        })
    }

    const handleIncludedToggle = (key: string) => {
        setFormData((prev) => ({
            ...prev,
            included: {
                ...prev.included,
                [key]: !prev.included[key as keyof typeof prev.included]
            }
        }))
    }

    const handleSubmitSubject = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setFormError('')
        setSuccessMessage('')

        const editing = editingSubject
        const isEditing = Boolean(editing)
        const targetId = editing ? encodeURIComponent(getSubjectKey(editing)) : ''
        const endpoint = isEditing ? `${subjectsUrl}/${targetId}` : createSubjectUrl
        const method = isEditing ? 'PUT' : 'POST'

        try {
            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            const data = await res.json().catch(() => ({})) as any
            if (!res.ok) {
                throw new Error(
                    data?.error ||
                    data?.message ||
                    (isEditing ? 'Failed to update subject.' : 'Failed to create subject.')
                )
            }

            const savedSubject: SubjectItem = data?.subject || data

            if (isEditing && editing) {
                const editingKey = getSubjectKey(editing)
                setSubjects((prev) =>
                    prev.map((item) =>
                        getSubjectKey(item) === editingKey ? savedSubject : item
                    )
                )
                setSuccessMessage(
                    `Subject "${savedSubject.name}" (${savedSubject.code}) updated.`
                )
            } else {
                setSubjects((prev) => [savedSubject, ...prev])
                setSuccessMessage(
                    `Subject "${savedSubject.name}" (${savedSubject.code}) added.`
                )
            }

            closeModal()
        } catch (err: any) {
            setFormError(err?.message || 'Could not save subject.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleDeleteSubject = async (subject: SubjectItem) => {
        const key = getSubjectKey(subject)
        if (!key) return
        const confirmed = window.confirm(
            `Delete subject "${subject.name}" (${subject.code})? This cannot be undone.`
        )
        if (!confirmed) return

        setDeletingKey(key)
        setError('')
        setSuccessMessage('')

        try {
            const res = await fetch(
                `${subjectsUrl}/${encodeURIComponent(key)}`,
                { method: 'DELETE' }
            )

            const data = await res.json().catch(() => ({})) as any
            if (!res.ok) {
                throw new Error(data?.error || data?.message || 'Failed to delete subject.')
            }

            setSubjects((prev) => prev.filter((item) => getSubjectKey(item) !== key))
            setSuccessMessage(`Subject "${subject.name}" (${subject.code}) deleted.`)
        } catch (err: any) {
            setError(err?.message || 'Could not delete subject.')
        } finally {
            setDeletingKey('')
        }
    }

    const inputClass =
        'w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10'

    return (
        <div className="min-h-screen flex-1 overflow-y-auto bg-zinc-50 text-zinc-900">
            <div className="max-w-7xl mx-auto p-6 sm:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                            Subjects
                        </h1>
                        <p className="text-sm text-zinc-500 mt-1">
                            {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'} ·{' '}
                            {colleges.length} {colleges.length === 1 ? 'college' : 'colleges'} ·{' '}
                            {universities.length} {universities.length === 1 ? 'university' : 'universities'}
                            {hasActiveFilters && (
                                <span className="ml-1.5 text-zinc-700 font-medium">
                                    · Showing {filteredSubjects.length}
                                </span>
                            )}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={fetchData}
                            disabled={loading}
                            className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-100 disabled:opacity-50 cursor-pointer"
                        >
                            {loading ? 'Refreshing...' : 'Refresh'}
                        </button>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-zinc-900 text-sm font-medium text-white shadow-xs transition hover:bg-zinc-800 cursor-pointer"
                        >
                            + Add Subject
                        </button>
                    </div>
                </div>

                {/* Feedback Banners */}
                {successMessage && (
                    <div className="mb-4 px-4 py-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm flex items-center justify-between gap-4">
                        <span>{successMessage}</span>
                        <button
                            type="button"
                            onClick={() => setSuccessMessage('')}
                            className="text-xs font-medium text-emerald-700 hover:text-emerald-900 underline shrink-0 cursor-pointer"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-sm flex items-center justify-between gap-4">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={fetchData}
                            className="text-xs font-medium text-rose-700 hover:text-rose-900 underline shrink-0 cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Search & Filters Toolbar */}
                <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-xs mb-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search name, code, college, uni..."
                            className={inputClass}
                        />

                        <select
                            value={selectedUniversity}
                            onChange={(e) => {
                                const nextUni = e.target.value
                                setSelectedUniversity(nextUni)
                                if (
                                    nextUni &&
                                    selectedCollege &&
                                    collegeMap[selectedCollege]?.uni_code !== nextUni
                                ) {
                                    setSelectedCollege('')
                                }
                            }}
                            className={inputClass}
                        >
                            <option value="">All Universities</option>
                            {universities.map((uni) => (
                                <option key={uni.code} value={uni.code}>
                                    {uni.nic_name ? `${uni.nic_name} (${uni.code})` : `${uni.name} (${uni.code})`}
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedCollege}
                            onChange={(e) => setSelectedCollege(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">All Colleges</option>
                            {collegesForFilter.map((col) => (
                                <option key={col.code} value={col.code}>
                                    {col.nic_name || col.name} ({col.code})
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedDegType}
                            onChange={(e) => setSelectedDegType(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">All Levels (UG/PG)</option>
                            {DEG_TYPES.map((type) => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedDegName}
                            onChange={(e) => setSelectedDegName(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">All Degrees</option>
                            {DEG_NAMES.map((deg) => (
                                <option key={deg} value={deg}>
                                    {deg}
                                </option>
                            ))}
                        </select>
                    </div>

                    {hasActiveFilters && (
                        <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-end">
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="text-xs font-medium text-zinc-600 hover:text-zinc-900 underline cursor-pointer"
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Subjects Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="h-48 rounded-xl border border-zinc-200 bg-white animate-pulse p-5 flex flex-col justify-between"
                            >
                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <div className="h-5 w-20 bg-zinc-200 rounded" />
                                        <div className="h-5 w-24 bg-zinc-200 rounded" />
                                    </div>
                                    <div className="h-5 w-3/4 bg-zinc-200 rounded" />
                                    <div className="h-4 w-1/2 bg-zinc-100 rounded" />
                                </div>
                                <div className="h-7 w-full bg-zinc-100 rounded" />
                            </div>
                        ))}
                    </div>
                ) : filteredSubjects.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center shadow-xs">
                        <p className="text-base font-semibold text-zinc-900 mb-1">
                            No subjects found
                        </p>
                        <p className="text-sm text-zinc-500 mb-5">
                            {subjects.length === 0
                                ? 'Get started by adding your first subject.'
                                : 'Try adjusting your search or filter selections.'}
                        </p>
                        {subjects.length === 0 ? (
                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="px-4 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
                            >
                                + Add Subject
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="px-4 py-2 rounded-lg text-sm font-medium border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                            >
                                Reset filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredSubjects.map((subject, idx) => {
                            const key = getSubjectKey(subject) || `${subject.code}-${idx}`
                            const college = collegeMap[subject.col_code]
                            const effectiveUniCode = subject.uni_code || college?.uni_code || ''
                            const university = universityMap[effectiveUniCode]
                            const activeFlags = INCLUDED_KEYS.filter(
                                (k) => Boolean(subject.included?.[k])
                            )
                            const isDeleting = deletingKey === getSubjectKey(subject)

                            const collegeLabel = college
                                ? `${college.name} (${college.code})`
                                : subject.col_code
                            const universityLabel = university
                                ? `${university.nic_name || university.name} (${university.code})`
                                : effectiveUniCode

                            return (
                                <div
                                    key={key}
                                    className="group rounded-xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs transition hover:border-zinc-300 hover:shadow-sm"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-3">
                                            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200">
                                                {subject.code}
                                            </span>
                                            <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                                                {subject.deg_type} · {subject.deg_name}
                                            </span>
                                        </div>

                                        <h2 className="font-semibold text-base text-zinc-900 leading-snug">
                                            {subject.name}
                                        </h2>
                                        <p className="text-xs font-medium text-zinc-500 mt-0.5">
                                            {subject.nic_name}
                                        </p>
                                        <p
                                            className="text-xs text-zinc-500 mt-2 truncate"
                                            title={collegeLabel}
                                        >
                                            {collegeLabel}
                                        </p>
                                        {universityLabel && (
                                            <p
                                                className="text-xs text-zinc-400 mt-0.5 truncate"
                                                title={university ? `${university.name} (${university.code})` : universityLabel}
                                            >
                                                {universityLabel}
                                            </p>
                                        )}
                                    </div>

                                    <div className="border-t border-zinc-100 pt-3.5 flex items-center justify-between gap-3">
                                        <div className="flex flex-wrap gap-1.5 min-w-0">
                                            {activeFlags.length > 0 ? (
                                                activeFlags.map((flag) => (
                                                    <span
                                                        key={flag}
                                                        className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700"
                                                    >
                                                        {flag}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-xs text-zinc-400">
                                                    No course flags
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(subject)}
                                                className="px-2.5 py-1 rounded-md border border-zinc-300 bg-white text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteSubject(subject)}
                                                disabled={isDeleting}
                                                className="px-2.5 py-1 rounded-md border border-rose-200 bg-white text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                                            >
                                                {isDeleting ? 'Deleting...' : 'Delete'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Create / Edit Subject Modal */}
            {isModalOpen && (
                <div
                    className="fixed inset-0 z-50 bg-zinc-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
                    onClick={closeModal}
                >
                    <div
                        className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-4 mb-5 border-b border-zinc-100">
                            <h2 className="text-lg font-bold text-zinc-900">
                                {editingSubject
                                    ? `Edit Subject (${editingSubject.code})`
                                    : 'Add New Subject'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close modal"
                                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {formError && (
                            <div className="mb-4 px-3.5 py-2.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleSubmitSubject} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                        University *
                                    </label>
                                    {universities.length > 0 ? (
                                        <select
                                            name="uni_code"
                                            value={formData.uni_code}
                                            onChange={handleFieldChange}
                                            required
                                            className={inputClass}
                                        >
                                            <option value="" disabled>
                                                Select a university
                                            </option>
                                            {universities.map((uni) => (
                                                <option key={uni.code} value={uni.code}>
                                                    {uni.name} ({uni.code})
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            name="uni_code"
                                            value={formData.uni_code}
                                            onChange={handleFieldChange}
                                            required
                                            placeholder="e.g. UNI001"
                                            className={`${inputClass} uppercase`}
                                        />
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                        College *
                                    </label>
                                    {collegesForModal.length > 0 ? (
                                        <select
                                            name="col_code"
                                            value={formData.col_code}
                                            onChange={handleFieldChange}
                                            required
                                            className={inputClass}
                                        >
                                            <option value="" disabled>
                                                Select a college
                                            </option>
                                            {collegesForModal.map((col) => (
                                                <option key={col.code} value={col.code}>
                                                    {col.name} ({col.code})
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            name="col_code"
                                            value={formData.col_code}
                                            onChange={handleFieldChange}
                                            required
                                            placeholder="e.g. COL001"
                                            className={`${inputClass} uppercase`}
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                        Degree Level *
                                    </label>
                                    <select
                                        name="deg_type"
                                        value={formData.deg_type}
                                        onChange={handleFieldChange}
                                        required
                                        className={inputClass}
                                    >
                                        {DEG_TYPES.map((type) => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                        Degree Name *
                                    </label>
                                    <select
                                        name="deg_name"
                                        value={formData.deg_name}
                                        onChange={handleFieldChange}
                                        required
                                        className={inputClass}
                                    >
                                        {DEG_NAMES.map((deg) => (
                                            <option key={deg} value={deg}>
                                                {deg}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                        Subject Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleFieldChange}
                                        required
                                        placeholder="e.g. Dogri"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                                        Nickname / Short Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="nic_name"
                                        value={formData.nic_name}
                                        onChange={handleFieldChange}
                                        required
                                        placeholder="e.g. DO"
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-zinc-700 mb-2">
                                    Included Course Categories
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {INCLUDED_KEYS.map((key) => {
                                        const checked = Boolean(
                                            formData.included[key as keyof typeof formData.included]
                                        )
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => handleIncludedToggle(key)}
                                                className={`px-3 py-2 rounded-lg border text-xs font-semibold uppercase transition cursor-pointer ${
                                                    checked
                                                        ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                                                        : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
                                                }`}
                                            >
                                                {key}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 rounded-lg bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 transition cursor-pointer"
                                >
                                    {submitting
                                        ? 'Saving...'
                                        : editingSubject
                                            ? 'Save Changes'
                                            : 'Create Subject'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Subjects