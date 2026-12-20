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
    name: string
    nic_name?: string
    col_code?: string
    uni_code?: string
    deg_type?: string
    deg_name?: string
}

interface PaperItem {
    _id?: string
    code: string
    sub_code: string
    sub_name?: string
    col_code: string
    uni_code?: string
    semester: string
    included: string
    exam_type: string
    acd_year: number
    file_url: string
    preview_url?: string
    downloads?: number
    views?: number
}

interface PapersProps {
    apiBaseUrl?: string
    defaultCollegeCode?: string
}

const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'] as const
const INCLUDED_TYPES = ['major', 'minor', 'sec', 'voc', 'md', 'vac'] as const
const EXAM_TYPES = ['external', 'internal'] as const

const createInitialFormState = (
    defaultColCode = '',
    defaultUniCode = '',
    defaultSubCode = '',
    defaultSubName = ''
) => ({
    code: '',
    col_code: defaultColCode,
    uni_code: defaultUniCode,
    sub_code: defaultSubCode,
    sub_name: defaultSubName,
    semester: '1st',
    included: 'major',
    exam_type: 'external',
    acd_year: String(new Date().getFullYear()),
    file_url: '',
    preview_url: ''
})

type FormState = ReturnType<typeof createInitialFormState>

function getPaperKey(paper: PaperItem): string {
    return paper._id || paper.code
}

function extractList<T>(data: unknown, keys: string[]): T[] {
    if (Array.isArray(data)) return data as T[]
    if (data && typeof data === 'object') {
        const record = data as Record<string, unknown>
        for (const key of keys) {
            if (Array.isArray(record[key])) return record[key] as T[]
        }
    }
    return []
}

function getErrorMessage(data: unknown, fallback: string): string {
    if (data && typeof data === 'object') {
        const record = data as Record<string, unknown>
        if (typeof record.error === 'string' && record.error) return record.error
        if (typeof record.message === 'string' && record.message) return record.message
    }
    return fallback
}

function getErrorText(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback
}

const Papers = ({ apiBaseUrl = '', defaultCollegeCode = '' }: PapersProps) => {
    const base = apiBaseUrl.replace(/\/+$/, '')
    const collegesUrl = `${base}/api/colleges`
    const universitiesUrl = `${base}/api/universities`
    const subjectsUrl = `${base}/api/subjects`
    const createPaperUrl = `${base}/api/papers/create`
    const papersBaseUrl = `${base}/api/papers`

    const [papers, setPapers] = useState<PaperItem[]>([])
    const [colleges, setColleges] = useState<CollegeItem[]>([])
    const [universities, setUniversities] = useState<UniversityItem[]>([])
    const [subjects, setSubjects] = useState<SubjectItem[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // College & filters
    const [selectedCollege, setSelectedCollege] = useState(defaultCollegeCode)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedSemester, setSelectedSemester] = useState('')
    const [selectedIncluded, setSelectedIncluded] = useState('')
    const [selectedExamType, setSelectedExamType] = useState('')
    const [selectedYear, setSelectedYear] = useState('')

    // Create / Edit Modal state
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingPaper, setEditingPaper] = useState<PaperItem | null>(null)
    const [formData, setFormData] = useState<FormState>(() =>
        createInitialFormState(defaultCollegeCode)
    )
    const [submitting, setSubmitting] = useState(false)
    const [deletingKey, setDeletingKey] = useState('')
    const [formError, setFormError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const fetchMetadata = useCallback(async () => {
        try {
            const [colRes, uniRes, subRes] = await Promise.all([
                fetch(collegesUrl, { cache: 'no-store' }),
                fetch(universitiesUrl, { cache: 'no-store' }),
                fetch(subjectsUrl, { cache: 'no-store' })
            ])
            const colData = await colRes.json().catch(() => ({})) as unknown
            const uniData = await uniRes.json().catch(() => ({})) as unknown
            const subData = await subRes.json().catch(() => ({})) as unknown

            const colList = extractList<CollegeItem>(colData, ['colleges', 'data'])
            const uniList = extractList<UniversityItem>(uniData, ['universities', 'data'])
            const subList = extractList<SubjectItem>(subData, ['subjects', 'data'])

            setColleges(colList)
            setUniversities(uniList)
            setSubjects(subList)

            const activeColCode =
                selectedCollege || defaultCollegeCode || colList[0]?.code || 'COL001'
            if (!selectedCollege && activeColCode) {
                setSelectedCollege(activeColCode)
            }
            return activeColCode
        } catch {
            const fallbackCode = selectedCollege || defaultCollegeCode || 'COL001'
            if (!selectedCollege) setSelectedCollege(fallbackCode)
            return fallbackCode
        }
    }, [collegesUrl, universitiesUrl, subjectsUrl, selectedCollege, defaultCollegeCode])

    const fetchPapersByCollege = useCallback(
        async (collegeCodeOverride?: string) => {
            setLoading(true)
            setError('')
            try {
                const activeCode = (
                    collegeCodeOverride ??
                    selectedCollege ??
                    (await fetchMetadata())
                )
                    .trim()
                    .toUpperCase()

                if (!activeCode) {
                    setPapers([])
                    setLoading(false)
                    return
                }

                const res = await fetch(
 `${papersBaseUrl}/college/${encodeURIComponent(activeCode)}`,
                    { cache: 'no-store' }
                )
                const data: unknown = await res.json().catch(() => null)

                if (!res.ok) {
                    throw new Error(
                        getErrorMessage(data, `Failed to load papers for ${activeCode}.`)
                    )
                }

                const list = extractList<PaperItem>(data, ['papers', 'data'])
                setPapers(list)
            } catch (err: unknown) {
                setError(getErrorText(err, 'Something went wrong while fetching papers.'))
            } finally {
                setLoading(false)
            }
        },
        [papersBaseUrl, selectedCollege, fetchMetadata]
    )

    useEffect(() => {
        void (async () => {
            const colCode = await fetchMetadata()
            await fetchPapersByCollege(colCode)
        })()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const closeModal = useCallback(() => {
        setIsModalOpen(false)
        setEditingPaper(null)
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

    const handleCollegeChange = async (nextCollegeCode: string) => {
        setSelectedCollege(nextCollegeCode)
        await fetchPapersByCollege(nextCollegeCode)
    }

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

    const subjectMap = useMemo(() => {
        const map: Record<string, SubjectItem> = {}
        for (const sub of subjects) {
            map[sub.code] = sub
        }
        return map
    }, [subjects])

    const collegesForModal = useMemo(() => {
        if (!formData.uni_code) return colleges
        const matching = colleges.filter((col) => col.uni_code === formData.uni_code)
        return matching.length > 0 ? matching : colleges
    }, [colleges, formData.uni_code])

    const subjectsForModal = useMemo(() => {
        if (!formData.col_code) return subjects
        const matching = subjects.filter((sub) => sub.col_code === formData.col_code)
        return matching.length > 0 ? matching : subjects
    }, [subjects, formData.col_code])

    const availableYears = useMemo(() => {
        const years = new Set<number>()
        for (const p of papers) {
            if (typeof p.acd_year === 'number' && !Number.isNaN(p.acd_year)) {
                years.add(p.acd_year)
            }
        }
        return Array.from(years).sort((a, b) => b - a)
    }, [papers])

    const hasActiveFilters = Boolean(
        searchQuery.trim() ||
        selectedSemester ||
        selectedIncluded ||
        selectedExamType ||
        selectedYear
    )

    const clearFilters = () => {
        setSearchQuery('')
        setSelectedSemester('')
        setSelectedIncluded('')
        setSelectedExamType('')
        setSelectedYear('')
    }

    const filteredPapers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return papers.filter((paper) => {
            const subName = paper.sub_name || subjectMap[paper.sub_code]?.name || ''
            const col = collegeMap[paper.col_code]
            const effectiveUniCode = paper.uni_code || col?.uni_code || ''
            const uni = universityMap[effectiveUniCode]

            const matchesSemester = !selectedSemester || paper.semester === selectedSemester
            const matchesIncluded =
                !selectedIncluded ||
                (paper.included || '').toLowerCase() === selectedIncluded.toLowerCase()
            const matchesExamType =
                !selectedExamType ||
                (paper.exam_type || '').toLowerCase() === selectedExamType.toLowerCase()
            const matchesYear =
                !selectedYear || String(paper.acd_year) === selectedYear
            const matchesQuery =
                !q ||
                paper.code?.toLowerCase().includes(q) ||
                paper.sub_code?.toLowerCase().includes(q) ||
                subName.toLowerCase().includes(q) ||
                paper.col_code?.toLowerCase().includes(q) ||
                effectiveUniCode.toLowerCase().includes(q) ||
                col?.name?.toLowerCase().includes(q) ||
                uni?.name?.toLowerCase().includes(q) ||
                paper.semester?.toLowerCase().includes(q) ||
                paper.exam_type?.toLowerCase().includes(q) ||
                paper.included?.toLowerCase().includes(q) ||
                String(paper.acd_year ?? '').includes(q)

            return (
                matchesSemester &&
                matchesIncluded &&
                matchesExamType &&
                matchesYear &&
                matchesQuery
            )
        })
    }, [
        papers,
        subjectMap,
        collegeMap,
        universityMap,
        searchQuery,
        selectedSemester,
        selectedIncluded,
        selectedExamType,
        selectedYear
    ])

    const openCreateModal = () => {
        const activeColCode = selectedCollege || colleges[0]?.code || 'COL001'
        const matchedCol = collegeMap[activeColCode]
        const firstSub =
            subjects.find((s) => s.col_code === activeColCode) || subjects[0]
        setEditingPaper(null)
        setFormError('')
        setFormData(
            createInitialFormState(
                activeColCode,
                matchedCol?.uni_code || universities[0]?.code || papers[0]?.uni_code || '',
                firstSub?.code || '',
                firstSub?.name || ''
            )
        )
        setIsModalOpen(true)
    }

    const openEditModal = (paper: PaperItem) => {
        const matchedCol = collegeMap[paper.col_code]
        setEditingPaper(paper)
        setFormError('')
        setFormData({
            code: paper.code || '',
            col_code: paper.col_code || selectedCollege || '',
            uni_code:
                paper.uni_code ||
                matchedCol?.uni_code ||
                universities[0]?.code ||
 '',
            sub_code: paper.sub_code || '',
            sub_name: paper.sub_name || subjectMap[paper.sub_code]?.name || '',
            semester: paper.semester || '1st',
            included: paper.included || 'major',
            exam_type: paper.exam_type || 'external',
            acd_year: paper.acd_year
                ? String(paper.acd_year)
                : String(new Date().getFullYear()),
            file_url: paper.file_url || '',
            preview_url: paper.preview_url || ''
        })
        setIsModalOpen(true)
    }

    const handleFieldChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target
        setFormData((prev) => {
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
            if (name === 'col_code') {
                const matchedCol = collegeMap[value]
                return {
                    ...prev,
                    col_code: value,
                    uni_code: matchedCol?.uni_code || prev.uni_code
                }
            }
            if (name === 'sub_code') {
                const matchedSub = subjectMap[value]
                return {
                    ...prev,
                    sub_code: value,
                    sub_name: matchedSub?.name || prev.sub_name
                }
            }
            return { ...prev, [name]: value }
        })
    }

    const handleSubmitPaper = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        setFormError('')
        setSuccessMessage('')

        const editing = editingPaper
        const isEditing = Boolean(editing)
        const targetId = editing ? encodeURIComponent(getPaperKey(editing)) : ''
        const endpoint = isEditing ? `${papersBaseUrl}/${targetId}` : createPaperUrl
        const method = isEditing ? 'PUT' : 'POST'

        const payload = {
            ...(formData.code.trim() ? { code: formData.code.trim().toUpperCase() } : {}),
            col_code: formData.col_code.trim().toUpperCase(),
            ...(formData.uni_code.trim()
                ? { uni_code: formData.uni_code.trim().toUpperCase() }
                : {}),
            sub_code: formData.sub_code.trim().toUpperCase(),
            sub_name: formData.sub_name.trim(),
            semester: formData.semester.trim(),
            included: formData.included.trim().toLowerCase(),
            exam_type: formData.exam_type.trim().toLowerCase(),
            acd_year: Number(formData.acd_year),
            file_url: formData.file_url.trim(),
            ...(formData.preview_url.trim()
                ? { preview_url: formData.preview_url.trim() }
                : {})
        }

        try {
            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            const data: unknown = await res.json().catch(() => null)
            if (!res.ok) {
                throw new Error(
                    getErrorMessage(
                        data,
                        isEditing ? 'Failed to update paper.' : 'Failed to create paper.'
                    )
                )
            }

            const record = data && typeof data === 'object' ? (data as Record<string, unknown>) : null
            const savedPaper = (record?.paper ?? data) as PaperItem

            if (isEditing && editing) {
                const editingKey = getPaperKey(editing)
                setPapers((prev) =>
                    prev.map((item) =>
                        getPaperKey(item) === editingKey ? savedPaper : item
                    )
                )
                setSuccessMessage(
 `Paper "${savedPaper.code}" (${savedPaper.sub_name || savedPaper.sub_code}) updated.`
                )
            } else {
                if (savedPaper.col_code === selectedCollege) {
                    setPapers((prev) => [savedPaper, ...prev])
                }
                setSuccessMessage(
 `Paper "${savedPaper.code}" (${savedPaper.sub_name || savedPaper.sub_code}) added.`
                )
            }

            closeModal()
        } catch (err: unknown) {
            setFormError(getErrorText(err, 'Could not save paper.'))
        } finally {
            setSubmitting(false)
        }
    }

    const handleDeletePaper = async (paper: PaperItem) => {
        const key = getPaperKey(paper)
        if (!key) return
        const confirmed = window.confirm(
 `Delete paper "${paper.code}" (${paper.sub_name || paper.sub_code})? This cannot be undone.`
        )
        if (!confirmed) return

        setDeletingKey(key)
        setError('')
        setSuccessMessage('')

        try {
            const res = await fetch(
 `${papersBaseUrl}/${encodeURIComponent(key)}`,
                { method: 'DELETE' }
            )
            const data: unknown = await res.json().catch(() => null)
            if (!res.ok) {
                throw new Error(getErrorMessage(data, 'Failed to delete paper.'))
            }

            setPapers((prev) => prev.filter((item) => getPaperKey(item) !== key))
            setSuccessMessage(`Paper "${paper.code}" deleted.`)
        } catch (err: unknown) {
            setError(getErrorText(err, 'Could not delete paper.'))
        } finally {
            setDeletingKey('')
        }
    }

    const inputClass = 'ja-input'

    const activeCollege = collegeMap[selectedCollege]
    const activeUniversity = activeCollege?.uni_code
        ? universityMap[activeCollege.uni_code]
        : undefined

    return (
        <div className="w-full">
            <div className="mx-auto max-w-7xl">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <p className="ja-eyebrow">Administration</p>
                        <h1 className="mt-1 text-2xl font-bold tracking-[-0.03rem] text-black sm:text-3xl">
                            Question Papers
                        </h1>
                        <p className="text-sm text-black-muted mt-1">
                            {papers.length} {papers.length === 1 ? 'paper' : 'papers'} in{' '}
                            <span className="font-medium text-black-secondary">
                                {activeCollege?.nic_name || activeCollege?.name || selectedCollege || '—'}
                            </span>
                            {selectedCollege && (
                                <span className="font-mono text-xs text-black-faint ml-1">
                                    ({selectedCollege})
                                </span>
                            )}
                            {activeUniversity && (
                                <span className="text-black-faint">
                                    {' '}· {activeUniversity.nic_name || activeUniversity.name}
                                </span>
                            )}
                            {hasActiveFilters && (
                                <span className="ml-1.5 text-black-secondary font-medium">
                                    · Showing {filteredPapers.length}
                                </span>
                            )}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => void fetchPapersByCollege()}
                            disabled={loading}
                            className="ja-btn-secondary"
                        >
                            {loading ? 'Refreshing...' : 'Refresh'}
                        </button>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="ja-btn-primary"
                        >
                            + Add Paper
                        </button>
                    </div>
                </div>

                {/* Feedback Banners */}
                {successMessage && (
                    <div className="ja-banner-success mb-4">
                        <span>{successMessage}</span>
                        <button
                            type="button"
                            onClick={() => setSuccessMessage('')}
                            className="text-xs font-medium text-black-muted hover:text-black underline shrink-0 cursor-pointer"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {error && (
                    <div className="ja-banner-danger mb-4">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => void fetchPapersByCollege()}
                            className="text-xs font-medium text-danger hover:underline shrink-0 cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* College Selector & Filters Toolbar */}
                <div className="ja-card mb-6 p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                        {colleges.length > 0 ? (
                            <select
                                value={selectedCollege}
                                onChange={(e) => void handleCollegeChange(e.target.value)}
                                className={inputClass}
                            >
                                {colleges.map((col) => (
                                    <option key={col.code} value={col.code}>
                                        {col.nic_name || col.name} ({col.code})
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <input
                                type="text"
                                value={selectedCollege}
                                onChange={(e) => setSelectedCollege(e.target.value.toUpperCase())}
                                onBlur={(e) => void fetchPapersByCollege(e.target.value)}
                                placeholder="College code (COL001)"
                                className={`${inputClass} uppercase`}
                            />
                        )}

                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search paper code, subject, year..."
                            className={`lg:col-span-2 ${inputClass}`}
                        />

                        <select
                            value={selectedSemester}
                            onChange={(e) => setSelectedSemester(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">All Semesters</option>
                            {SEMESTERS.map((sem) => (
                                <option key={sem} value={sem}>
                                    {sem} Sem
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedIncluded}
                            onChange={(e) => setSelectedIncluded(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">All Courses</option>
                            {INCLUDED_TYPES.map((inc) => (
                                <option key={inc} value={inc}>
                                    {inc.toUpperCase()}
                                </option>
                            ))}
                        </select>

                        <div className="flex gap-2">
                            <select
                                value={selectedExamType}
                                onChange={(e) => setSelectedExamType(e.target.value)}
                                className={inputClass}
                            >
                                <option value="">All Exams</option>
                                {EXAM_TYPES.map((ex) => (
                                    <option key={ex} value={ex}>
                                        {ex}
                                    </option>
                                ))}
                            </select>

                            {availableYears.length > 0 && (
                                <select
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(e.target.value)}
                                    className="ja-input w-auto"
                                >
                                    <option value="">Year</option>
                                    {availableYears.map((yr) => (
                                        <option key={yr} value={String(yr)}>
                                            {yr}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </div>

                    {hasActiveFilters && (
                        <div className="mt-3 pt-3 border-t border-hairline flex items-center justify-end">
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="text-xs font-medium text-black-muted hover:text-black underline cursor-pointer"
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Papers Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="ja-card h-48 animate-pulse p-5 flex flex-col justify-between"
                            >
                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <div className="h-5 w-20 bg-hairline/70 rounded" />
                                        <div className="h-5 w-24 bg-hairline/70 rounded" />
                                    </div>
                                    <div className="h-5 w-3/4 bg-hairline/70 rounded" />
                                    <div className="h-4 w-1/2 bg-hairline/40 rounded" />
                                </div>
                                <div className="h-7 w-full bg-hairline/40 rounded" />
                            </div>
                        ))}
                    </div>
                ) : filteredPapers.length === 0 ? (
                    <div className="ja-card p-12 text-center">
                        <p className="text-base font-semibold text-black mb-1">
                            No papers found
                        </p>
                        <p className="text-sm text-black-muted mb-5">
                            {papers.length === 0
                                ? 'No papers available for this college yet.'
                                : 'Try adjusting your search or filter selections.'}
                        </p>
                        {papers.length === 0 ? (
                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="ja-btn-primary"
                            >
                                + Add Paper
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="ja-btn-secondary"
                            >
                                Reset filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredPapers.map((paper, idx) => {
                            const key = getPaperKey(paper) || `${paper.code}-${idx}`
                            const subjectTitle =
                                paper.sub_name || subjectMap[paper.sub_code]?.name || paper.sub_code
                            const college = collegeMap[paper.col_code]
                            const effectiveUniCode = paper.uni_code || college?.uni_code || ''
                            const university = universityMap[effectiveUniCode]
                            const isDeleting = deletingKey === getPaperKey(paper)

                            return (
                                <div
                                    key={key}
                                    className="ja-card group flex flex-col justify-between gap-4 p-5 transition hover:border-black-faint/40 hover:shadow-elevated"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-3">
                                            <span className="ja-badge-mono">
                                                {paper.code}
                                            </span>
                                            <span className="ja-badge">
                                                {paper.semester} Sem · {paper.acd_year}
                                            </span>
                                        </div>

                                        <h2 className="font-semibold text-base text-black leading-snug">
                                            {subjectTitle}
                                        </h2>
                                        <p className="text-xs font-mono text-black-muted mt-1 truncate">
                                            {paper.sub_code} · {college?.nic_name || paper.col_code}
                                            {university ? ` · ${university.nic_name || university.code}` : effectiveUniCode ? ` · ${effectiveUniCode}` : ''}
                                        </p>

                                        <div className="flex items-center gap-3 text-xs text-black-muted mt-2.5">
                                            <span>Views: {paper.views ?? 0}</span>
                                            <span>Downloads: {paper.downloads ?? 0}</span>
                                            {paper.file_url && (
                                                <a
                                                    href={paper.file_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="font-medium text-primary hover:text-primary-active underline"
                                                >
                                                    PDF
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    <div className="border-t border-hairline pt-3.5 flex items-center justify-between gap-3">
                                        <div className="flex flex-wrap gap-1.5 min-w-0">
                                            {paper.included && (
                                                <span className="rounded-md border border-hairline bg-canvas-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.125px] text-black-muted">
                                                    {paper.included}
                                                </span>
                                            )}
                                            {paper.exam_type && (
                                                <span className="text-[11px] font-medium uppercase px-2 py-0.5 rounded-md border border-hairline text-black-muted">
                                                    {paper.exam_type}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(paper)}
                                                className="ja-btn-utility"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleDeletePaper(paper)}
                                                disabled={isDeleting}
                                                className="ja-btn-danger"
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

            {/* Create / Edit Paper Modal */}
            {isModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                    onClick={closeModal}
                >
                    <div
                        className="ja-modal max-w-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-4 mb-5 border-b border-hairline">
                            <h2 className="text-lg font-bold text-black">
                                {editingPaper
                                    ? `Edit Paper (${editingPaper.code})`
                                    : 'Add New Paper'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close modal"
                                className="ja-icon-btn"
                            >
                                ✕
                            </button>
                        </div>

                        {formError && (
                            <div role="alert" className="ja-banner-danger mb-4">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleSubmitPaper} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="ja-label">
                                        University
                                    </label>
                                    {universities.length > 0 ? (
                                        <select
                                            name="uni_code"
                                            value={formData.uni_code}
                                            onChange={handleFieldChange}
                                            className={inputClass}
                                        >
                                            <option value="">Select a university</option>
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
                                            placeholder="UNI001"
                                            className={`${inputClass} uppercase`}
                                        />
                                    )}
                                </div>

                                <div>
                                    <label className="ja-label">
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
                                            placeholder="COL001"
                                            className={`${inputClass} uppercase`}
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="ja-label">
                                        Subject Code *
                                    </label>
                                    {subjectsForModal.length > 0 ? (
                                        <select
                                            name="sub_code"
                                            value={formData.sub_code}
                                            onChange={handleFieldChange}
                                            required
                                            className={inputClass}
                                        >
                                            <option value="" disabled>
                                                Select a subject
                                            </option>
                                            {subjectsForModal.map((sub) => (
                                                <option key={sub.code} value={sub.code}>
                                                    {sub.name} ({sub.code})
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            name="sub_code"
                                            value={formData.sub_code}
                                            onChange={handleFieldChange}
                                            required
                                            placeholder="SUB040"
                                            className={`${inputClass} uppercase`}
                                        />
                                    )}
                                </div>

                                <div>
                                    <label className="ja-label">
                                        Subject Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="sub_name"
                                        value={formData.sub_name}
                                        onChange={handleFieldChange}
                                        required
                                        placeholder="Botany"
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="ja-label">
                                        Semester *
                                    </label>
                                    <select
                                        name="semester"
                                        value={formData.semester}
                                        onChange={handleFieldChange}
                                        required
                                        className={inputClass}
                                    >
                                        {SEMESTERS.map((sem) => (
                                            <option key={sem} value={sem}>
                                                {sem}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="ja-label">
                                        Included *
                                    </label>
                                    <select
                                        name="included"
                                        value={formData.included}
                                        onChange={handleFieldChange}
                                        required
                                        className={inputClass}
                                    >
                                        {INCLUDED_TYPES.map((inc) => (
                                            <option key={inc} value={inc}>
                                                {inc.toUpperCase()}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="ja-label">
                                        Exam Type *
                                    </label>
                                    <select
                                        name="exam_type"
                                        value={formData.exam_type}
                                        onChange={handleFieldChange}
                                        required
                                        className={inputClass}
                                    >
                                        {EXAM_TYPES.map((ex) => (
                                            <option key={ex} value={ex}>
                                                {ex}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="ja-label">
                                        Academic Year *
                                    </label>
                                    <input
                                        type="number"
                                        name="acd_year"
                                        value={formData.acd_year}
                                        onChange={handleFieldChange}
                                        required
                                        placeholder="2025"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="ja-label">
                                        Paper Code (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        name="code"
                                        value={formData.code}
                                        onChange={handleFieldChange}
                                        placeholder="PAP001"
                                        className={`${inputClass} uppercase`}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="ja-label">
                                    File URL (PDF) *
                                </label>
                                <input
                                    type="url"
                                    name="file_url"
                                    value={formData.file_url}
                                    onChange={handleFieldChange}
                                    required
                                    placeholder="https://res.cloudinary.com/.../paper.pdf"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="ja-label">
                                    Preview URL (Optional)
                                </label>
                                <input
                                    type="url"
                                    name="preview_url"
                                    value={formData.preview_url}
                                    onChange={handleFieldChange}
                                    placeholder="Auto-generated if left blank"
                                    className={inputClass}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-4 border-t border-hairline">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="ja-btn-secondary"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="ja-btn-primary"
                                >
                                    {submitting
                                        ? 'Saving...'
                                        : editingPaper
                                            ? 'Save Changes'
                                            : 'Create Paper'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Papers