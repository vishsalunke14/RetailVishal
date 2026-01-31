import { useState, useEffect, useMemo } from 'react'
import { FileDown, FileUp, X, Loader2 } from 'lucide-react'
import { getProcessedLoans, CreditRequest } from '../services/api'
import './CsvHistory.css'

const STORAGE_KEY = 'admin_csv_history'

export type CsvHistoryEntry = {
  id: string
  fromDate: string
  toDate: string
  approvedCount: number
  generatedAt: string
  csvContent: string
}

function getPastSaturdays(count: number): { from: string; to: string }[] {
  const pairs: { from: string; to: string }[] = []
  const now = new Date()
  for (let i = 0; i < count; i++) {
    const sat = new Date(now)
    sat.setDate(sat.getDate() - (sat.getDay() + 1) - i * 7)
    const toDate = new Date(sat)
    const fromDate = new Date(sat)
    fromDate.setDate(fromDate.getDate() - 6)
    pairs.push({
      from: fromDate.toISOString().slice(0, 10),
      to: toDate.toISOString().slice(0, 10),
    })
  }
  return pairs
}

function seedSampleHistory(): CsvHistoryEntry[] {
  const pairs = getPastSaturdays(5)
  return pairs.map((p, i) => {
    const generatedAt = new Date(p.to)
    generatedAt.setHours(23, 59, 0, 0)
    const id = `csv-${generatedAt.getTime()}-${i}`
    const approvedCount = Math.floor(Math.random() * 30) + 5
    const csvContent = `Transaction ID,User,Amount,Status,Date\n${Array.from({ length: approvedCount }, (_, j) => `TXN-${1000 + j},User ${j + 1},${(Math.random() * 5000 + 500).toFixed(2)},APPROVED,${p.to}`).join('\n')}`
    return {
      id,
      fromDate: p.from,
      toDate: p.to,
      approvedCount,
      generatedAt: generatedAt.toISOString(),
      csvContent,
    }
  })
}

function loadHistory(): CsvHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CsvHistoryEntry[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  const seeded = seedSampleHistory()
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
  return seeded
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { dateStyle: 'medium' })
}

function downloadCsv(entry: CsvHistoryEntry) {
  const blob = new Blob([entry.csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `approved_transactions_${entry.fromDate}_to_${entry.toDate}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function escapeCsv(value: string): string {
  return (value || '').replace(/"/g, '""')
}

function buildCsvFromRecords(records: CreditRequest[], fromDate: string, toDate: string): string {
  const headers = ['Loan ID', 'Username', 'Name', 'Phone Number', 'Bank Account Number', 'IFSC Code', 'Amount']
  const rows = records.map((r) => {
    const amount = r.approvedAmount ?? r.requestedAmount ?? 0
    return [
      String(r.id),
      escapeCsv(r.userEmail || ''),
      escapeCsv(r.userName || ''),
      escapeCsv(r.userPhoneNumber || ''),
      escapeCsv(r.bankAccountNumber ?? ''),
      escapeCsv(r.ifscCode ?? ''),
      String(amount),
    ].map((c) => `"${c}"`).join(',')
  })
  return [headers.map((h) => `"${h}"`).join(','), ...rows].join('\n')
}

function downloadExportCsv(records: CreditRequest[], fromDate: string, toDate: string) {
  const csv = buildCsvFromRecords(records, fromDate, toDate)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `approved_transactions_${fromDate}_to_${toDate}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

const CsvHistory = () => {
  const [entries, setEntries] = useState<CsvHistoryEntry[]>([])
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportFromDate, setExportFromDate] = useState('')
  const [exportToDate, setExportToDate] = useState('')
  const [exportRecords, setExportRecords] = useState<CreditRequest[] | null>(null)
  const [exportLoading, setExportLoading] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'oldest-to-latest' | 'latest-to-oldest'>('latest-to-oldest')

  useEffect(() => {
    setEntries(loadHistory())
  }, [])

  const sortedEntries = useMemo(() => {
    const list = [...entries]
    list.sort((a, b) => {
      const dateA = new Date(a.generatedAt).getTime()
      const dateB = new Date(b.generatedAt).getTime()
      return sortOrder === 'oldest-to-latest' ? dateA - dateB : dateB - dateA
    })
    return list
  }, [entries, sortOrder])

  const handleLoadExportRecords = async () => {
    if (!exportFromDate || !exportToDate) {
      setExportError('Please select both From date and To date.')
      return
    }
    const from = new Date(exportFromDate)
    const to = new Date(exportToDate)
    if (from > to) {
      setExportError('From date must be on or before To date.')
      return
    }
    setExportError(null)
    setExportRecords(null)
    setExportLoading(true)
    try {
      const all = await getProcessedLoans()
      const approved = all.filter((loan) => (loan.status || '').toUpperCase() === 'APPROVED')
      const fromStart = new Date(exportFromDate)
      fromStart.setHours(0, 0, 0, 0)
      const toEnd = new Date(exportToDate)
      toEnd.setHours(23, 59, 59, 999)
      const inRange = approved.filter((loan) => {
        const d = new Date(loan.updatedAt || loan.createdAt || '')
        return d >= fromStart && d <= toEnd
      })
      setExportRecords(inRange)
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Failed to load records.')
    } finally {
      setExportLoading(false)
    }
  }

  const handleExportCsv = () => {
    if (!exportRecords || exportRecords.length === 0 || !exportFromDate || !exportToDate) return
    downloadExportCsv(exportRecords, exportFromDate, exportToDate)
  }

  const closeExportModal = () => {
    setShowExportModal(false)
    setExportFromDate('')
    setExportToDate('')
    setExportRecords(null)
    setExportError(null)
  }

  return (
    <div className="csv-history-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Weekly Reports</h1>
          <p className="page-subtitle">Approved transaction reports generated every <span className="subtitle-highlight">Saturday</span> — view and download past CSVs</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="export-range-btn"
            onClick={() => setShowExportModal(true)}
            title="Export by date range"
          >
            <FileUp size={18} />
            Export
          </button>
        </div>
      </div>

      <div className="csv-history-card premium-card">
        <div className="csv-history-toolbar">
          <label htmlFor="csv-sort-order" className="csv-sort-label">Sort:</label>
          <select
            id="csv-sort-order"
            className="csv-sort-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'oldest-to-latest' | 'latest-to-oldest')}
            aria-label="Sort reports by date"
          >
            <option value="oldest-to-latest">Oldest to latest</option>
            <option value="latest-to-oldest">Latest to oldest</option>
          </select>
        </div>
        <div className="table-container">
          <table className="csv-history-table">
            <thead>
              <tr>
                <th>From Date</th>
                <th>To Date</th>
                <th className="col-approved-count">No. of Approved Requests</th>
                <th>Generated On</th>
                <th>Download</th>
              </tr>
            </thead>
            <tbody>
              {sortedEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No CSV history yet. New files are generated every Saturday.
                  </td>
                </tr>
              ) : (
                sortedEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDate(entry.fromDate)}</td>
                    <td>{formatDate(entry.toDate)}</td>
                    <td className="col-approved-count">{entry.approvedCount}</td>
                    <td>{formatDate(entry.generatedAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="download-csv-btn"
                        onClick={() => downloadCsv(entry)}
                        title="Download CSV"
                      >
                        <FileDown size={18} />
                        Download
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showExportModal && (
        <div className="export-modal-overlay" onClick={closeExportModal}>
          <div className="export-modal-content premium-card" onClick={(e) => e.stopPropagation()}>
            <div className="export-modal-header">
              <h2>Export by date range</h2>
              <button type="button" className="export-modal-close" onClick={closeExportModal} title="Close">
                <X size={24} />
              </button>
            </div>
            <div className="export-modal-body">
              <p className="export-modal-desc">Choose a date range to load approved records, then export as CSV.</p>
              <div className="export-date-fields">
                <div className="export-field">
                  <label htmlFor="export-from">From date</label>
                  <input
                    id="export-from"
                    type="date"
                    value={exportFromDate}
                    onChange={(e) => setExportFromDate(e.target.value)}
                    className="export-date-input"
                  />
                </div>
                <div className="export-field">
                  <label htmlFor="export-to">To date</label>
                  <input
                    id="export-to"
                    type="date"
                    value={exportToDate}
                    onChange={(e) => setExportToDate(e.target.value)}
                    className="export-date-input"
                  />
                </div>
              </div>
              {exportError && <p className="export-error">{exportError}</p>}
              <div className="export-actions">
                <button
                  type="button"
                  className="export-load-btn"
                  onClick={handleLoadExportRecords}
                  disabled={exportLoading}
                >
                  {exportLoading ? (
                    <>
                      <Loader2 size={18} className="spin" />
                      Loading…
                    </>
                  ) : (
                    'Load records'
                  )}
                </button>
              </div>
              {exportRecords !== null && (
                <div className="export-result">
                  <p className="export-result-count">
                    Found <strong>{exportRecords.length}</strong> approved record{exportRecords.length !== 1 ? 's' : ''} in this period.
                  </p>
                  <button
                    type="button"
                    className="export-download-btn"
                    onClick={handleExportCsv}
                    disabled={exportRecords.length === 0}
                  >
                    <FileDown size={18} />
                    Export CSV
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CsvHistory
