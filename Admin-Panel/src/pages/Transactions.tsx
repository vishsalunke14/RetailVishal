import { useState, useEffect, useMemo, useRef } from 'react'
import { utils, writeFile } from 'xlsx'
import { motion, AnimatePresence } from 'framer-motion'
import Toast, { ToastType } from '../components/ui/Toast'
import {
  getAllTransactions,
  getProcessedLoans,
  acceptLoanRequest,
  rejectLoanRequest,
  getLoanWithInstallments,
  updateTransactionId,
  TransactionHistory,
  CreditRequest,
  InstallmentItem
} from '../services/api'
import {
  RefreshCw,
  Download,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  Mail,

  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,


  ArrowUpDown,
  ChevronUp,
  AlertTriangle,

  Eye,
  Wallet,
  FileText,
  CalendarClock,

  Clock,


  CheckCircle2,
  FileStack,
  Filter,
  X,
  XCircle,
  TrendingUp,
  Rows,
  List,
  Check,
  Pencil
} from 'lucide-react'
import './Transactions.css'


type SortField = 'id' | 'userName' | 'commissionAmount' | 'date' | 'purpose'
type SortOrder = 'asc' | 'desc'
type TransactionIdFilter = 'ALL' | 'WITH_ID' | 'WITHOUT_ID'

const Transactions = () => {
  const [transactions, setTransactions] = useState<TransactionHistory[]>([])
  const [loanRequests, setLoanRequests] = useState<CreditRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACCEPTED' | 'REJECTED' | 'ON_HOLD'>('ALL')
  const [transactionIdFilter, setTransactionIdFilter] = useState<TransactionIdFilter>('ALL')

  // Advanced Filters State
  const [showFilters, setShowFilters] = useState(false)

  // Temp state (for inputs)
  const [tempLoanAmountRange, setTempLoanAmountRange] = useState<{ min: string, max: string }>({ min: '', max: '' })
  const [tempEmiAmountRange, setTempEmiAmountRange] = useState<{ min: string, max: string }>({ min: '', max: '' })
  const [tempInstallmentsFilter, setTempInstallmentsFilter] = useState('')
  const [tempDateFrom, setTempDateFrom] = useState('')
  const [tempDateTo, setTempDateTo] = useState('')

  // Active state (for filtering)
  const [activeLoanAmountRange, setActiveLoanAmountRange] = useState<{ min: string, max: string }>({ min: '', max: '' })
  const [activeEmiAmountRange, setActiveEmiAmountRange] = useState<{ min: string, max: string }>({ min: '', max: '' })
  const [activeInstallmentsFilter, setActiveInstallmentsFilter] = useState('')
  const [activeDateFrom, setActiveDateFrom] = useState('')
  const [activeDateTo, setActiveDateTo] = useState('')

  const [sortField, setSortField] = useState<SortField>('id')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState<number>(() => {
    const saved = localStorage.getItem('transactions_itemsPerPage')
    return saved ? parseInt(saved) : 10
  })
  const [pageJumpInput, setPageJumpInput] = useState('')
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionHistory | null>(null)
  // Toast notification state
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState<ToastType>('success')
  // Modal tabs: Details | EMI Schedule
  const [modalTab, setModalTab] = useState<'details' | 'emi'>('details')
  const [emiSchedule, setEmiSchedule] = useState<InstallmentItem[] | null>(null)
  const [emiScheduleLoading, setEmiScheduleLoading] = useState(false)
  const [emiScheduleError, setEmiScheduleError] = useState<string | null>(null)
  // ON HOLD approval flow from Transactions modal (now uses a separate modal)
  const [showOnHoldApproveForm, setShowOnHoldApproveForm] = useState(false)
  const [onHoldApproveAmount, setOnHoldApproveAmount] = useState<string>('')
  const [onHoldApproveRemark, setOnHoldApproveRemark] = useState<string>('')
  // ON HOLD reject flow from Transactions modal (now uses a separate modal)
  const [showOnHoldRejectForm, setShowOnHoldRejectForm] = useState(false)
  const [onHoldRejectRemark, setOnHoldRejectRemark] = useState<string>('')

  // Manual transaction ID storage (per event) – persisted in localStorage
  const [transactionIdMap, setTransactionIdMap] = useState<Record<number, string>>({})
  const [transactionIdDraft, setTransactionIdDraft] = useState<string>('')
  const transactionIdInputRef = useRef<HTMLInputElement>(null)

  // Pagination Toggle State
  const [paginationEnabled, setPaginationEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('transactions_paginationEnabled')
    return saved === null ? true : saved === 'true'
  })

  // Load saved transaction IDs from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem('transactions_manualTransactionIds')
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>
        const normalized: Record<number, string> = {}
        Object.entries(parsed).forEach(([key, value]) => {
          const id = Number(key)
          if (!Number.isNaN(id) && typeof value === 'string') {
            normalized[id] = value
          }
        })
        setTransactionIdMap(normalized)
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Persist transaction IDs to localStorage whenever they change
  useEffect(() => {
    const toStore: Record<string, string> = {}
    Object.entries(transactionIdMap).forEach(([key, value]) => {
      if (value && value.trim()) {
        toStore[key] = value
      }
    })
    localStorage.setItem('transactions_manualTransactionIds', JSON.stringify(toStore))
  }, [transactionIdMap])

  // Helper: transaction ID from backend (loan) first, then localStorage fallback
  const getDisplayTransactionId = (loanId: number): string =>
    (loanRequests.find((l) => l.id === loanId)?.transactionId ?? transactionIdMap[loanId] ?? '').trim()

  // Keep draft in sync with currently selected transaction
  useEffect(() => {
    if (selectedTransaction) {
      setTransactionIdDraft(getDisplayTransactionId(selectedTransaction.id))
    } else {
      setTransactionIdDraft('')
    }
  }, [selectedTransaction?.id, loanRequests, transactionIdMap])

  const saveCurrentTransactionId = async () => {
    if (!selectedTransaction) return
    const trimmed = transactionIdDraft.trim()
    try {
      await updateTransactionId(selectedTransaction.id, trimmed)
      setLoanRequests((prev) =>
        prev.map((l) => (l.id === selectedTransaction.id ? { ...l, transactionId: trimmed || undefined } : l))
      )
      if (trimmed) {
        setTransactionIdMap((prev) => ({ ...prev, [selectedTransaction.id]: trimmed }))
      } else {
        setTransactionIdMap((prev) => {
          const next = { ...prev }
          delete next[selectedTransaction.id]
          return next
        })
      }
      setToastMessage('Transaction ID saved successfully!')
      setToastType('success')
      setShowToast(true)
    } catch (e) {
      setToastMessage(e instanceof Error ? e.message : 'Failed to save transaction ID')
      setToastType('error')
      setShowToast(true)
    }
  }

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [transactionsData, processedLoansData] = await Promise.all([
        getAllTransactions(),
        getProcessedLoans() // Fetch APPROVED and REJECTED loans for transactions page
      ])
      setTransactions(transactionsData)
      setLoanRequests(processedLoansData)

      // Convert loan requests to TransactionHistory format and merge with existing transactions
      const loanTransactions: TransactionHistory[] = processedLoansData.map(loan => {
        const actionDate = loan.updatedAt || loan.createdAt
        const dateObj = new Date(actionDate)
        const status = (loan.status || '').toUpperCase()

        // Determine transaction type based on status
        let transactionType: string
        if (status === 'APPROVED') {
          transactionType = 'LOAN_APPROVED'
        } else if (status === 'REJECTED') {
          transactionType = 'LOAN_REJECTED'
        } else if (status === 'ONHOLD' || status === 'ON_HOLD') {
          transactionType = 'LOAN_ON_HOLD'
        } else {
          // Fallback for any other status
          transactionType = 'LOAN_REJECTED'
        }

        return {
          id: loan.id,
          userId: loan.userId,
          userName: loan.userName || `User ${loan.userId}`,
          userPhoneNumber: loan.userPhoneNumber,
          userEmail: loan.userEmail || `user${loan.userId}@example.com`,
          invoiceNumber: null,
          requestNumber: loan.requestNumber || `REQ${loan.id}`,
          date: dateObj.toISOString().split('T')[0],
          time: dateObj.toTimeString().split(' ')[0],
          commissionAmount: loan.approvedAmount || loan.requestedAmount,
          totalAmountOfSale: loan.requestedAmount,
          walletBalance: loan.walletBalance,
          transactionType: transactionType,
          purpose: loan.purpose || null,
          remarks: loan.remarks || null,
          createdAt: actionDate
        }
      })

      // Merge and deduplicate by ID (in case a loan transaction already exists)
      const allTransactions = [...transactionsData, ...loanTransactions]
      const uniqueTransactions = Array.from(
        new Map(allTransactions.map(t => [t.id, t])).values()
      )
      setTransactions(uniqueTransactions)
    } catch (err) {
      setError('Failed to fetch data. Please try again.')
      console.error('Error fetching data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Reset modal tab and EMI state when a different transaction is selected
  useEffect(() => {
    if (selectedTransaction) {
      setModalTab('details')
      setEmiSchedule(null)
      setEmiScheduleLoading(false)
      setEmiScheduleError(null)
    }
  }, [selectedTransaction?.id])

  // Open modal to approve an ON HOLD loan from the Transactions modal
  const openApproveOnHoldModal = () => {
    if (!selectedTransaction) return
    // Keep amount field empty by default (no prefill)
    setOnHoldApproveAmount('')
    setOnHoldApproveRemark('')
    setShowOnHoldApproveForm(true)
  }

  // Confirm approval for an ON HOLD loan from the Transactions modal
  const handleApproveOnHold = async () => {
    if (!selectedTransaction) return

    const amount = parseFloat(onHoldApproveAmount)
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid approval amount.')
      return
    }

    try {
      await acceptLoanRequest(
        selectedTransaction.id,
        amount,
        onHoldApproveRemark || 'Approved by admin from Transactions'
      )
      await fetchData()
      setSelectedTransaction(null)
      setShowOnHoldApproveForm(false)
      setOnHoldApproveAmount('')
      setOnHoldApproveRemark('')
    } catch (err) {
      console.error('Error approving ON HOLD loan from Transactions:', err)
      setError('Failed to approve on-hold loan. Please try again.')
    }
  }

  const handleEmiTabClick = () => {
    setModalTab('emi')
    if (
      selectedTransaction?.transactionType === 'LOAN_APPROVED' &&
      emiSchedule === null &&
      !emiScheduleLoading
    ) {
      setEmiScheduleLoading(true)
      setEmiScheduleError(null)
      getLoanWithInstallments(selectedTransaction.id)
        .then((r) => setEmiSchedule(r.installments || []))
        .catch((e) => setEmiScheduleError(e?.message || 'Failed to load EMI schedule'))
        .finally(() => setEmiScheduleLoading(false))
    }
  }

  // Open modal to reject an ON HOLD loan from the Transactions modal
  const openRejectOnHoldModal = () => {
    if (!selectedTransaction) return
    setOnHoldRejectRemark('')
    setShowOnHoldRejectForm(true)
  }

  // Confirm rejection for an ON HOLD loan from the Transactions modal
  const handleRejectOnHold = async () => {
    if (!selectedTransaction) return

    try {
      await rejectLoanRequest(
        selectedTransaction.id,
        onHoldRejectRemark || 'Rejected by admin from Transactions'
      )
      await fetchData()
      setSelectedTransaction(null)
      setShowOnHoldApproveForm(false)
      setOnHoldApproveAmount('')
      setOnHoldApproveRemark('')
      setShowOnHoldRejectForm(false)
      setOnHoldRejectRemark('')
    } catch (err) {
      console.error('Error rejecting ON HOLD loan from Transactions:', err)
      setError('Failed to reject on-hold loan. Please try again.')
    }
  }

  // Save pagination preference to localStorage
  useEffect(() => {
    localStorage.setItem('transactions_paginationEnabled', String(paginationEnabled))
  }, [paginationEnabled])

  // Save items per page preference to localStorage
  useEffect(() => {
    localStorage.setItem('transactions_itemsPerPage', String(itemsPerPage))
  }, [itemsPerPage])

  const filteredAndSortedTransactions = useMemo(() => {
    let filtered = transactions

    // Filter by search (ID, user, reference, manual transaction ID)
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase().trim()
      filtered = filtered.filter(t => {
        const manualId = (loanRequests.find((l) => l.id === t.id)?.transactionId ?? transactionIdMap[t.id] ?? '').toLowerCase()
        return (
          String(t.id).toLowerCase().includes(searchLower) ||
          t.userName?.toLowerCase().includes(searchLower) ||
          t.userPhoneNumber?.toLowerCase().includes(searchLower) ||
          t.userEmail?.toLowerCase().includes(searchLower) ||
          t.invoiceNumber?.toLowerCase().includes(searchLower) ||
          t.requestNumber?.toLowerCase().includes(searchLower) ||
          t.purpose?.toLowerCase().includes(searchLower) ||
          manualId.includes(searchLower)
        )
      })
    }


    // Filter by status
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(t => {
        // ACCEPTED catches LOAN_APPROVED and all other default successful types (COMMISSION, etc)
        // effectively everything that is NOT REJECTED and NOT ON_HOLD
        if (statusFilter === 'ACCEPTED') {
          return t.transactionType !== 'LOAN_REJECTED' && t.transactionType !== 'LOAN_ON_HOLD'
        }
        if (statusFilter === 'REJECTED') return t.transactionType === 'LOAN_REJECTED'
        if (statusFilter === 'ON_HOLD') return t.transactionType === 'LOAN_ON_HOLD'
        return true
      })
    }

    // Filter by manual Transaction ID status
    if (transactionIdFilter !== 'ALL') {
      filtered = filtered.filter(t => {
        const tid = (loanRequests.find((l) => l.id === t.id)?.transactionId ?? transactionIdMap[t.id] ?? '').trim()
        const hasId = Boolean(tid)
        if (transactionIdFilter === 'WITH_ID') return hasId
        if (transactionIdFilter === 'WITHOUT_ID') return !hasId
        return true
      })
    }

    // Date range filter (transaction date)
    if (activeDateFrom) {
      filtered = filtered.filter(t => (t.date || '') >= activeDateFrom)
    }
    if (activeDateTo) {
      filtered = filtered.filter(t => (t.date || '') <= activeDateTo)
    }

    // Advanced Filters (Use Active State)
    // Loan Amount
    if (activeLoanAmountRange.min) {
      filtered = filtered.filter(t => t.commissionAmount >= parseFloat(activeLoanAmountRange.min))
    }
    if (activeLoanAmountRange.max) {
      filtered = filtered.filter(t => t.commissionAmount <= parseFloat(activeLoanAmountRange.max))
    }

    // EMI Amount (Calculated as commissionAmount / 12)
    if (activeEmiAmountRange.min) {
      const minEmi = parseFloat(activeEmiAmountRange.min)
      filtered = filtered.filter(t => (t.commissionAmount / 12) >= minEmi)
    }
    if (activeEmiAmountRange.max) {
      const maxEmi = parseFloat(activeEmiAmountRange.max)
      filtered = filtered.filter(t => (t.commissionAmount / 12) <= maxEmi)
    }

    // Installments (Hardcoded as 12 for now)
    if (activeInstallmentsFilter) {
      const targetInstallments = parseInt(activeInstallmentsFilter)
      // Since all currently have 12, this will either show all (if 12) or none
      filtered = filtered.filter(_ => 12 === targetInstallments)
    }

    return filtered.sort((a, b) => {
      const aValue = a[sortField as keyof TransactionHistory]
      const bValue = b[sortField as keyof TransactionHistory]

      if (aValue === undefined || bValue === undefined) return 0

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue)
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue
      }

      return 0
    })
  }, [searchQuery, transactions, sortField, sortOrder, statusFilter, activeLoanAmountRange, activeEmiAmountRange, activeInstallmentsFilter, activeDateFrom, activeDateTo, transactionIdFilter, transactionIdMap, loanRequests])

  const paginatedTransactions = useMemo(() => {
    if (!paginationEnabled) {
      return filteredAndSortedTransactions
    }
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredAndSortedTransactions.slice(startIndex, startIndex + itemsPerPage)
  }, [filteredAndSortedTransactions, currentPage, paginationEnabled, itemsPerPage])

  const totalPages = Math.ceil(filteredAndSortedTransactions.length / itemsPerPage)

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage)
      setPageJumpInput('')
    }
  }

  const handleItemsPerPageChange = (newSize: number) => {
    setItemsPerPage(newSize)
    setCurrentPage(1) // Reset to first page when changing items per page
  }

  const handlePageJump = () => {
    const page = parseInt(pageJumpInput)
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      setCurrentPage(page)
      setPageJumpInput('')
    }
  }

  const handleExport = () => {
    // Export all transactions (ignore filters) but maintain sorting
    const sortedTransactions = [...transactions].sort((a, b) => {
      const aValue = a[sortField as keyof TransactionHistory]
      const bValue = b[sortField as keyof TransactionHistory]

      if (aValue === undefined || bValue === undefined) return 0

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue)
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue
      }

      return 0
    })

    const getStatusLabel = (transactionType: string) => {
      const type = (transactionType || '').toUpperCase()
      if (type === 'LOAN_APPROVED') return 'Approved'
      if (type === 'LOAN_REJECTED') return 'Rejected'
      if (type === 'LOAN_ON_HOLD') return 'On Hold'
      return transactionType || ''
    }

    const dataToExport = sortedTransactions.map(t => {
      const loan = loanRequests.find(l => l.id === t.id)
      const tenureMonths = loan?.tenureMonths ?? 12
      const loanAmount = loan ? (loan.approvedAmount ?? loan.requestedAmount) : t.commissionAmount
      const monthlyEmi = tenureMonths > 0 ? loanAmount / tenureMonths : 0
      const txnId = (loanRequests.find((l) => l.id === t.id)?.transactionId ?? transactionIdMap[t.id] ?? '').trim()
      return {
        'Loan ID': t.id,
        'User Name': t.userName,
        'Email': t.userEmail,
        'Phone': t.userPhoneNumber ?? '',
        'Purpose': t.purpose ?? '',
        'Amount': t.commissionAmount,
        'Number of Installments': tenureMonths,
        'Monthly EMI': Math.round(monthlyEmi * 100) / 100,
        'Status': getStatusLabel(t.transactionType),
        'Transaction ID': txnId ?? ''
      }
    })

    const ws = utils.json_to_sheet(dataToExport)
    const wb = utils.book_new()
    utils.book_append_sheet(wb, ws, 'Transactions')
    writeFile(wb, `Transactions_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null || amount === undefined) return '₹0'
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }



  const getTransactionTypeInfo = (type: string) => {
    switch (type) {
      case 'COMMISSION':
        return { label: 'Commission', color: 'success', icon: ArrowUpRight }
      case 'LOAN_PAYMENT':
        return { label: 'Loan Payment', color: 'warning', icon: ArrowDownRight }
      case 'TOP_UP':
        return { label: 'Top Up', color: 'info', icon: ArrowUpRight }
      case 'INVOICE_DEDUCTION':
        return { label: 'Invoice Deduction', color: 'danger', icon: ArrowDownRight }
      case 'LOAN_APPROVED':
        return { label: 'Loan Approved', color: 'success', icon: ArrowUpRight }
      case 'LOAN_REJECTED':
        return { label: 'Loan Rejected', color: 'danger', icon: ArrowDownRight }
      case 'LOAN_ON_HOLD':
        return { label: 'Loan On Hold', color: 'warning', icon: Clock }
      default:
        return { label: type || 'Unknown', color: 'neutral', icon: Receipt }
    }
  }

  const stats = useMemo(() => {
    const totalRequests = loanRequests.length
    const approved = loanRequests.filter(r => r.status === 'APPROVED').length
    const rejected = loanRequests.filter(r => r.status === 'REJECTED').length
    const processed = approved + rejected

    const totalDisbursed = loanRequests
      .filter(r => r.status === 'APPROVED')
      .reduce((sum, r) => sum + (r.approvedAmount || r.requestedAmount), 0)

    const totalRepaid = transactions
      .filter(t => t.transactionType === 'LOAN_PAYMENT')
      .reduce((sum, t) => sum + t.commissionAmount, 0)

    const approvalRate = processed > 0 ? (approved / processed) * 100 : 0
    const repaymentRate = totalDisbursed > 0 ? (totalRepaid / totalDisbursed) * 100 : 0
    const averageLoan = approved > 0 ? totalDisbursed / approved : 0
    const totalTransactions = transactions.length

    return { totalRequests, approved, rejected, totalTransactions, approvalRate, repaymentRate, averageLoan, totalDisbursed, totalRepaid }
  }, [loanRequests, transactions])

  return (
    <div className="transactions-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-content">
          <h1>Transaction History</h1>
          <p>Complete history of loan request actions</p>
        </div>
        <div className="header-actions">
          <button className="refresh-btn" onClick={handleExport} title="Export to Excel">
            <Download size={18} />
            Export
          </button>
          <button
            className="refresh-btn"
            onClick={() => fetchData()}
            disabled={loading}
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card pending premium-card">
          <div className="stat-icon gradient-yellow">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.totalRequests - stats.approved - stats.rejected}</span>
            <span className="stat-label">Pending Requests</span>
          </div>
        </div>
        <div className="stat-card accepted premium-card">
          <div className="stat-icon gradient-green">
            <CheckCircle2 size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.approved}</span>
            <span className="stat-label">Accepted Requests</span>
          </div>
        </div>
        <div className="stat-card rejected premium-card">
          <div className="stat-icon gradient-red">
            <XCircle size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.rejected}</span>
            <span className="stat-label">Rejected Requests</span>
          </div>
        </div>
        <div className="stat-card volume premium-card">
          <div className="stat-icon gradient-dark">
            <FileStack size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.totalRequests}</span>
            <span className="stat-label">Total Requests</span>
          </div>
        </div>
        <div className="stat-card rate premium-card">
          <div className="stat-icon gradient-purple">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.approvalRate.toFixed(1)}%</span>
            <span className="stat-label">Approval Rate</span>
          </div>
        </div>
        <div className="stat-card avg premium-card">
          <div className="stat-icon gradient-dark">
            <Wallet size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{formatCurrency(stats.averageLoan)}</span>
            <span className="stat-label">Avg Loan Size</span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="toolbar-section">
        <div className="filters-row">
          <div className="search-box glass">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search by ID, user, email, purpose, or reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="status-filter-group glass" style={{ display: 'flex', alignItems: 'center', padding: '0 12px', height: '42px', borderRadius: 'var(--radius)', border: '1px solid var(--gray-200)', background: 'var(--white)' }}>
            <span className="label" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACCEPTED' | 'REJECTED' | 'ON_HOLD')}
              style={{ border: 'none', background: 'transparent', fontSize: '13px', fontWeight: 600, color: 'var(--gray-700)', outline: 'none', cursor: 'pointer' }}
            >
              <option value="ALL">All Status</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
              <option value="ON_HOLD">On Hold</option>
            </select>
          </div>
          <div className="status-filter-group txn-id-filter-group glass" style={{ display: 'flex', alignItems: 'center', padding: '0 12px', height: '42px', borderRadius: 'var(--radius)', border: '1px solid var(--gray-200)', background: 'var(--white)' }}>
            <span className="label" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Transaction ID</span>
            <select
              value={transactionIdFilter}
              onChange={(e) => setTransactionIdFilter(e.target.value as TransactionIdFilter)}
              style={{ border: 'none', background: 'transparent', fontSize: '13px', fontWeight: 600, color: 'var(--gray-700)', outline: 'none', cursor: 'pointer' }}
            >
              <option value="ALL">All</option>
              <option value="WITH_ID">With ID</option>
              <option value="WITHOUT_ID">Without ID</option>
            </select>
          </div>
          <button
            className={`filter-toggle-btn ${paginationEnabled ? '' : 'active'}`}
            onClick={() => setPaginationEnabled(!paginationEnabled)}
            title={paginationEnabled ? 'View all items' : 'Enable pagination'}
          >
            {paginationEnabled ? <Rows size={18} /> : <List size={18} />}
            {paginationEnabled ? 'Paginated' : 'All Items'}
          </button>
          <button
            className={`filter-toggle-btn ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
            title="Advanced Filters"
          >
            <Filter size={18} />
            <span>Filters</span>
            <ChevronDown
              size={16}
              className={`chevron-icon ${showFilters ? 'rotated' : ''}`}
            />
          </button>
          {(searchQuery || statusFilter !== 'ALL' || transactionIdFilter !== 'ALL' || activeDateFrom || activeDateTo || activeLoanAmountRange.min || activeLoanAmountRange.max || activeEmiAmountRange.min || activeEmiAmountRange.max || activeInstallmentsFilter) && (
            <button
              type="button"
              className="clear-all-filters-btn"
              onClick={() => {
                setSearchQuery('')
                setStatusFilter('ALL')
                setTransactionIdFilter('ALL')
                setTempDateFrom('')
                setTempDateTo('')
                setActiveDateFrom('')
                setActiveDateTo('')
                setTempLoanAmountRange({ min: '', max: '' })
                setTempEmiAmountRange({ min: '', max: '' })
                setTempInstallmentsFilter('')
                setActiveLoanAmountRange({ min: '', max: '' })
                setActiveEmiAmountRange({ min: '', max: '' })
                setActiveInstallmentsFilter('')
                setCurrentPage(1)
              }}
              title="Clear all search and filters"
            >
              <XCircle size={16} />
              Clear all
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="filter-panel glass"
          >
            <div className="filter-header">
              <h3>Advanced Filters</h3>
              <button className="close-filters" onClick={() => setShowFilters(false)}><X size={18} /></button>
            </div>
            <div className="filter-grid">
              <div className="filter-group">
                <label>Loan Amount Range</label>
                <div className="range-inputs">
                  <input
                    type="number"
                    placeholder="Min"
                    value={tempLoanAmountRange.min}
                    onChange={(e) => setTempLoanAmountRange({ ...tempLoanAmountRange, min: e.target.value })}
                  />
                  <span>-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={tempLoanAmountRange.max}
                    onChange={(e) => setTempLoanAmountRange({ ...tempLoanAmountRange, max: e.target.value })}
                  />
                </div>
              </div>
              <div className="filter-group">
                <label>EMI Amount Range</label>
                <div className="range-inputs">
                  <input
                    type="number"
                    placeholder="Min"
                    value={tempEmiAmountRange.min}
                    onChange={(e) => setTempEmiAmountRange({ ...tempEmiAmountRange, min: e.target.value })}
                  />
                  <span>-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={tempEmiAmountRange.max}
                    onChange={(e) => setTempEmiAmountRange({ ...tempEmiAmountRange, max: e.target.value })}
                  />
                </div>
              </div>
              <div className="filter-group">
                <label>No. of Installments</label>
                <input
                  type="number"
                  placeholder="e.g. 12"
                  value={tempInstallmentsFilter}
                  onChange={(e) => setTempInstallmentsFilter(e.target.value)}
                />
              </div>
              <div className="filter-group filter-group-date">
                <label>Date Range</label>
                <div className="range-inputs date-range-inputs">
                  <input
                    type="date"
                    placeholder="From"
                    value={tempDateFrom}
                    onChange={(e) => setTempDateFrom(e.target.value)}
                    className="date-range-input"
                  />
                  <span>-</span>
                  <input
                    type="date"
                    placeholder="To"
                    value={tempDateTo}
                    onChange={(e) => setTempDateTo(e.target.value)}
                    className="date-range-input"
                  />
                </div>
              </div>
            </div>
            <div className="filter-actions">
              <button
                className="reset-btn-header"
                onClick={() => {
                  setTempLoanAmountRange({ min: '', max: '' })
                  setTempEmiAmountRange({ min: '', max: '' })
                  setTempInstallmentsFilter('')
                  setTempDateFrom('')
                  setTempDateTo('')
                  setActiveLoanAmountRange({ min: '', max: '' })
                  setActiveEmiAmountRange({ min: '', max: '' })
                  setActiveInstallmentsFilter('')
                  setActiveDateFrom('')
                  setActiveDateTo('')
                }}
              >
                Reset Filters
              </button>
              <button
                className="apply-filters-btn"
                onClick={() => {
                  setActiveLoanAmountRange(tempLoanAmountRange)
                  setActiveEmiAmountRange(tempEmiAmountRange)
                  setActiveInstallmentsFilter(tempInstallmentsFilter)
                  setActiveDateFrom(tempDateFrom)
                  setActiveDateTo(tempDateTo)
                }}
              >
                Filter Results
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Alert */}
      {
        error && (
          <div className="error-alert animate-fade-in shadow-lg">
            <AlertTriangle size={20} />
            <span>{error}</span>
            <button onClick={() => setError(null)}>×</button>
          </div>
        )
      }

      {/* View Summary Indicator */}
      {filteredAndSortedTransactions.length > 0 && (
        <div className="view-summary">
          {paginationEnabled ? (
            <>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredAndSortedTransactions.length)}-{Math.min(currentPage * itemsPerPage, filteredAndSortedTransactions.length)} of {filteredAndSortedTransactions.length} {filteredAndSortedTransactions.length === 1 ? 'transaction' : 'transactions'}
            </>
          ) : (
            <>
              Showing all {filteredAndSortedTransactions.length} {filteredAndSortedTransactions.length === 1 ? 'transaction' : 'transactions'}
            </>
          )}
        </div>
      )}

      {/* Table */}
      <div className="table-container premium-card">
        {loading ? (
          <div className="loading-state">
            <Loader2 size={40} className="animate-spin" />
            <p>Gathering audit logs...</p>
          </div>
        ) : filteredAndSortedTransactions.length === 0 ? (
          <div className="empty-state">
            <Receipt size={48} />
            <h3>No events found</h3>
            <p>We couldn't find any wallet events matching your filters</p>
          </div>
        ) : (
          <>
            <table className="transactions-table desktop-table">
              <thead>
                <tr>
                  <th>
                    <div className="th-content">User ID</div>
                  </th>
                  <th onClick={() => handleSort('userName')} className="sortable">
                    <div className="th-content">
                      User Details {sortField === 'userName' ? (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />) : <ArrowUpDown size={12} className="sort-icon-placeholder" />}
                    </div>
                  </th>

                  <th onClick={() => handleSort('commissionAmount')} className="sortable">
                    <div className="th-content">
                      Loan Amount {sortField === 'commissionAmount' ? (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />) : <ArrowUpDown size={12} className="sort-icon-placeholder" />}
                    </div>
                  </th>
                  <th>
                    <div className="th-content" style={{ textAlign: 'center', width: '100%' }}>No. of Installments</div>
                  </th>
                  <th>
                    <div className="th-content">EMI Amount</div>
                  </th>
                  <th>
                    <div className="th-content">Status</div>
                  </th>
                  <th>
                    <div className="th-content" style={{ textAlign: 'center' }}>ID Status</div>
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode='sync'>
                  {paginatedTransactions.map((transaction) => {
                    // Get installments from loan request if available, otherwise default to 12
                    const loanRequest = loanRequests.find(lr => lr.id === transaction.id)
                    const numInstallments = loanRequest?.tenureMonths || 12
                    const emiAmount = transaction.commissionAmount && numInstallments > 0
                      ? transaction.commissionAmount / numInstallments
                      : 0

                    // Helper for status badge
                    const getStatusBadge = (type: string) => {
                      switch (type) {
                        case 'LOAN_APPROVED':
                          return <span className="status-badge green">Accepted</span>
                        case 'LOAN_REJECTED':
                          return <span className="status-badge red">Rejected</span>
                        case 'LOAN_ON_HOLD':
                          return <span className="status-badge orange">On Hold</span>
                        default:
                          // All other types are considered "Accepted" (successful) transactions
                          return <span className="status-badge green">Accepted</span>
                      }
                    }

                    return (
                      <motion.tr
                        key={transaction.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => setSelectedTransaction(transaction)}
                        style={{ cursor: 'pointer' }}
                        className="clickable-row"
                      >
                        <td><span className="user-id">{transaction.userId}</span></td>
                        <td>
                          <div className="user-details-row">
                            <div className="user-avatar">{transaction.userName?.charAt(0) || 'U'}</div>
                            <div className="user-info-text">
                              <span className="user-name">{transaction.userName || 'N/A'}</span>
                              <span className="user-contact"><Mail size={12} /> {transaction.userEmail}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="amount" style={{ color: 'var(--gray-900)' }}>
                            {formatCurrency(transaction.commissionAmount)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="installments">{numInstallments}</span>
                        </td>
                        <td>
                          <span className="amount emi">
                            {emiAmount ? formatCurrency(emiAmount) : '-'}
                          </span>
                        </td>
                        <td>
                          {getStatusBadge(transaction.transactionType)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div className="id-status-indicator">
                            {getDisplayTransactionId(transaction.id) ? (
                              <span className="status-dot green" title="Transaction ID available"></span>
                            ) : (
                              <span className="status-dot red" title="Transaction ID missing"></span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="actions-cell">
                            <div className="action-buttons">
                              <button
                                className="icon-btn view has-tooltip"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTransaction(transaction);
                                }}
                                title="View Detail"
                                data-tooltip="View Detail"
                                style={{ color: '#6366f1', borderColor: '#e0e7ff' }}
                              >
                                <Eye size={18} />
                              </button>
                            </div>
                          </div>
                        </td>
                      </motion.tr>
                    )
                  })}
                </AnimatePresence>
              </tbody>
            </table>

            {/* Mobile View */}
            <div className="mobile-cards">
              <AnimatePresence mode='popLayout'>
                {paginatedTransactions.map((transaction) => {

                  // Get installments from loan request if available, otherwise default to 12
                  const loanRequest = loanRequests.find(lr => lr.id === transaction.id)
                  const numInstallments = loanRequest?.tenureMonths || 12
                  const emiAmount = transaction.commissionAmount && numInstallments > 0
                    ? transaction.commissionAmount / numInstallments
                    : 0

                  // Helper for status badge
                  const renderStatusBadge = () => {
                    switch (transaction.transactionType) {
                      case 'LOAN_APPROVED':
                        return <span className="status-badge green">Accepted</span>
                      case 'LOAN_REJECTED':
                        return <span className="status-badge red">Rejected</span>
                      case 'LOAN_ON_HOLD':
                        return <span className="status-badge orange">On Hold</span>
                      default:
                        return <span className="status-badge green">Accepted</span>
                    }
                  }

                  return (
                    <motion.div
                      key={transaction.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="transaction-card premium-card"
                      onClick={() => setSelectedTransaction(transaction)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="card-header">
                        <span className="transaction-id">TXN-{transaction.id}</span>
                        {renderStatusBadge()}
                      </div>
                      <div className="card-body">
                        <div className="user-row-mobile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div className="user-avatar" style={{ width: '32px', height: '32px', fontSize: '12px' }}>{transaction.userName?.charAt(0) || 'U'}</div>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <h3 className="user-name" style={{ margin: 0, fontSize: '14px' }}>{transaction.userName || 'N/A'}</h3>
                              <span className="user-contact" style={{ fontSize: '11px' }}>{transaction.userId}</span>
                            </div>
                          </div>
                          <Eye size={18} style={{ opacity: 0.5, color: 'var(--gray-400)' }} />
                        </div>

                        {/* Stats Grid */}
                        <div className="mobile-stats-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '8px', marginBottom: '12px', background: 'var(--gray-50)', padding: '12px', borderRadius: 'var(--radius)' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <span style={{ fontSize: '10px', color: 'var(--gray-500)', fontWeight: 700, textTransform: 'uppercase' }}>Amount</span>
                            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--gray-900)' }}>{formatCurrency(transaction.commissionAmount)}</span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <span style={{ fontSize: '10px', color: 'var(--gray-500)', fontWeight: 700, textTransform: 'uppercase' }}>EMI</span>
                            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--gray-700)' }}>{emiAmount ? formatCurrency(emiAmount) : '-'}</span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <span style={{ fontSize: '10px', color: 'var(--gray-500)', fontWeight: 700, textTransform: 'uppercase' }}>Inst.</span>
                            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--gray-700)' }}>{numInstallments}</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>

            {/* Pagination Controls */}
            {paginationEnabled && filteredAndSortedTransactions.length > 0 && (
              <div className="pagination-controls" style={{ justifyContent: 'space-between' }}>
                {/* Navigation Buttons */}
                <div className="pagination-nav">
                  <button
                    className="pagination-btn nav-edge"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    title="First Page"
                  >
                    ⏮
                  </button>
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft size={18} />
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight size={18} />
                  </button>
                  <button
                    className="pagination-btn nav-edge"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    title="Last Page"
                  >
                    ⏭
                  </button>
                </div>

                {/* Page Jump and Items Per Page */}
                <div className="pagination-options">
                  {/* Page Jump */}
                  {totalPages > 1 && (
                    <div className="page-jump-group">
                      <span className="page-jump-label">Go to:</span>
                      <input
                        type="number"
                        min="1"
                        max={totalPages}
                        value={pageJumpInput}
                        onChange={(e) => setPageJumpInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handlePageJump()}
                        placeholder="#"
                        className="page-jump-input"
                      />
                      <button
                        className="pagination-btn"
                        onClick={handlePageJump}
                        disabled={!pageJumpInput}
                      >
                        Go
                      </button>
                    </div>
                  )}

                  {/* Items Per Page Selector */}
                  <div className="items-per-page-group">
                    <span className="items-per-page-label">Show:</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => handleItemsPerPageChange(parseInt(e.target.value))}
                      className="items-per-page-select"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="items-per-page-label">per page</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detailed Modal */}
      {
        selectedTransaction && (
          <div className="modal-overlay" onClick={() => setSelectedTransaction(null)}>
            <div className="modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title-row">
                  <div className="transaction-badge">TXN-{selectedTransaction.id}</div>
                  <h2>Transaction Details</h2>
                </div>
                <button className="close-btn" onClick={() => setSelectedTransaction(null)}>×</button>
              </div>

              {/* Details | EMI Schedule tabs */}
              <div className="modal-tabs">
                <button
                  className={`tab-btn ${modalTab === 'details' ? 'active' : ''}`}
                  onClick={() => setModalTab('details')}
                >
                  <FileText size={16} />
                  Details
                </button>
                <button
                  className={`tab-btn ${modalTab === 'emi' ? 'active' : ''}`}
                  onClick={handleEmiTabClick}
                >
                  <CalendarClock size={16} />
                  EMI Schedule
                </button>
              </div>

              <div className="modal-body">
                {modalTab === 'details' && (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className="modal-grid"
                    >
                      <div className="modal-column">
                        <div className="modal-section user-section">
                          <div className="section-header">
                            <div className="header-icon"><Mail size={18} /></div>
                            <h3>User Profile</h3>
                          </div>
                          <div className="detail-card">
                            <div className="detail-row">
                              <span className="label">Full Name</span>
                              <span className="value">{selectedTransaction.userName || 'N/A'}</span>
                            </div>
                            <div className="detail-row">
                              <span className="label">Email Address</span>
                              <span className="value">{selectedTransaction.userEmail}</span>
                            </div>
                            <div className="detail-row">
                              <span className="label">Contact Number</span>
                              <span className="value">{selectedTransaction.userPhoneNumber || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="modal-section info-section">
                          <div className="section-header">
                            <div className="header-icon"><FileText size={18} /></div>
                            <h3>Additional Info</h3>
                          </div>
                          <div className="detail-card">
                            <div className="detail-row">
                              <span className="label">Purpose/Description</span>
                              <span className="value">{selectedTransaction.purpose || 'N/A'}</span>
                            </div>
                            <div className="detail-row">
                              <span className="label">Udaan Wallet Balance</span>
                              <span className="value">
                                {selectedTransaction.walletBalance !== undefined
                                  ? formatCurrency(selectedTransaction.walletBalance)
                                  : 'N/A'}
                              </span>
                            </div>

                            {selectedTransaction.nextEmiDate && (
                              <div className="detail-row highlight-blue">
                                <span className="label">Next EMI Due</span>
                                <div className="value-group">
                                  <CalendarClock size={16} className="text-blue-500" />
                                  <span className="value">{formatDate(selectedTransaction.nextEmiDate)}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="modal-column">
                        <div className="modal-section amount-section">
                          <div className="section-header">
                            <div className="header-icon"><Wallet size={18} /></div>
                            <h3>Payment Details</h3>
                          </div>
                          <div className="detail-card">
                            <div className="detail-row highlight">
                              <span className="label">Amount</span>
                              <span className={`value amount ${getTransactionTypeInfo(selectedTransaction.transactionType).color}`}>
                                {formatCurrency(selectedTransaction.commissionAmount)}
                              </span>
                            </div>
                            <div className="detail-row">
                              <span className="label">No. of Installments</span>
                              <span className="value">12</span>
                            </div>
                            <div className="detail-row">
                              <span className="label">EMI per Month</span>
                              <span className="value">
                                {formatCurrency(selectedTransaction.commissionAmount ? selectedTransaction.commissionAmount / 12 : 0)}
                              </span>
                            </div>
                            <div className="detail-row">
                              <span className="label">Status</span>
                              <span className={`status-badge ${selectedTransaction.transactionType === 'LOAN_REJECTED'
                                ? 'red'
                                : selectedTransaction.transactionType === 'LOAN_ON_HOLD'
                                  ? 'orange'
                                  : 'green'
                                }`}>
                                {selectedTransaction.transactionType === 'LOAN_REJECTED'
                                  ? 'Rejected'
                                  : selectedTransaction.transactionType === 'LOAN_ON_HOLD'
                                    ? 'On Hold'
                                    : 'Accepted'}
                              </span>
                            </div>

                            <div className="detail-row" style={{ marginTop: '16px', borderTop: '1px solid var(--gray-100)', paddingTop: '16px' }}>
                              <span className="label">Payment Transaction ID</span>
                              <div
                                className="value"
                                style={{
                                  display: 'flex',
                                  gap: '8px',
                                  alignItems: 'center',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <input
                                  ref={transactionIdInputRef}
                                  type="text"
                                  className="glass-input"
                                  placeholder="Enter transaction ID"
                                  value={transactionIdDraft}
                                  onChange={(e) => setTransactionIdDraft(e.target.value)}
                                  onBlur={saveCurrentTransactionId}
                                  style={{ flex: '1 1 160px', minWidth: '0' }}
                                />
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  onClick={() => {
                                    const saved = (getDisplayTransactionId(selectedTransaction.id) ?? '').trim()
                                    const draft = transactionIdDraft.trim()
                                    if (draft !== saved) {
                                      saveCurrentTransactionId()
                                    } else {
                                      transactionIdInputRef.current?.focus()
                                    }
                                  }}
                                  style={{
                                    fontSize: '13px',
                                    padding: '8px 14px',
                                    borderRadius: '6px',
                                    border: `1px solid ${transactionIdDraft.trim() !== (getDisplayTransactionId(selectedTransaction.id) ?? '').trim() ? '#10b981' : '#6366f1'}`,
                                    background: transactionIdDraft.trim() !== (getDisplayTransactionId(selectedTransaction.id) ?? '').trim() ? '#10b981' : '#6366f1',
                                    color: '#ffffff',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    transition: 'all 0.2s ease',
                                    cursor: 'pointer',
                                  }}
                                  onMouseEnter={(e) => {
                                    const isEditing = transactionIdDraft.trim() !== (getDisplayTransactionId(selectedTransaction.id) ?? '').trim()
                                    if (isEditing) {
                                      e.currentTarget.style.background = '#059669'
                                      e.currentTarget.style.borderColor = '#059669'
                                    } else {
                                      e.currentTarget.style.background = '#4f46e5'
                                      e.currentTarget.style.borderColor = '#4f46e5'
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    const isEditing = transactionIdDraft.trim() !== (getDisplayTransactionId(selectedTransaction.id) ?? '').trim()
                                    if (isEditing) {
                                      e.currentTarget.style.background = '#10b981'
                                      e.currentTarget.style.borderColor = '#10b981'
                                    } else {
                                      e.currentTarget.style.background = '#6366f1'
                                      e.currentTarget.style.borderColor = '#6366f1'
                                    }
                                  }}
                                >
                                  {transactionIdDraft.trim() !== (getDisplayTransactionId(selectedTransaction.id) ?? '').trim() ? (
                                    <>
                                      <Check size={14} />
                                      Save
                                    </>
                                  ) : (
                                    <>
                                      <Pencil size={14} />
                                      Edit
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {selectedTransaction.remarks && (
                              <div className="detail-row remarks-row">
                                <span className="label">Remarks</span>
                                <div className="value remarks-box">{selectedTransaction.remarks}</div>
                              </div>
                            )}

                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                )}

                {modalTab === 'emi' && (
                  <div className="emi-schedule-panel">
                    {selectedTransaction.transactionType !== 'LOAN_APPROVED' ? (
                      <div className="emi-schedule-unavailable">
                        EMI schedule is only available for approved loans. This transaction is not an approved loan.
                      </div>
                    ) : emiScheduleLoading ? (
                      <div className="emi-schedule-loading">
                        <Loader2 size={32} className="animate-spin" />
                        <span>Loading EMI schedule...</span>
                      </div>
                    ) : emiScheduleError ? (
                      <div className="emi-schedule-error">{emiScheduleError}</div>
                    ) : emiSchedule && emiSchedule.length > 0 ? (
                      <>
                        {/* EMI Summary Stats */}
                        {(() => {
                          const paidCount = emiSchedule.filter(item => item.status === 'PAID').length;
                          const pendingCount = emiSchedule.filter(item => item.status !== 'PAID').length;
                          const totalCount = emiSchedule.length;

                          return (
                            <div className="emi-summary-stats">
                              <div className="emi-summary-card paid">
                                <div className="emi-summary-icon">
                                  <CheckCircle2 size={20} />
                                </div>
                                <div className="emi-summary-content">
                                  <div className="emi-summary-value">{paidCount}</div>
                                  <div className="emi-summary-label">Paid EMIs</div>
                                </div>
                              </div>
                              <div className="emi-summary-card pending">
                                <div className="emi-summary-icon">
                                  <Clock size={20} />
                                </div>
                                <div className="emi-summary-content">
                                  <div className="emi-summary-value">{pendingCount}</div>
                                  <div className="emi-summary-label">Pending EMIs</div>
                                </div>
                              </div>
                              <div className="emi-summary-card total">
                                <div className="emi-summary-icon">
                                  <Receipt size={20} />
                                </div>
                                <div className="emi-summary-content">
                                  <div className="emi-summary-value">{totalCount}</div>
                                  <div className="emi-summary-label">Total EMIs</div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        <div className="emi-schedule-table-wrap">
                          <table className="emi-schedule-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Due Date</th>
                                <th>EMI Amount</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {emiSchedule.map((row) => (
                                <tr key={row.installmentId || row.installmentNumber}>
                                  <td>{row.installmentNumber}</td>
                                  <td>{formatDate(row.dueDate)}</td>
                                  <td>{formatCurrency(row.emiAmount)}</td>
                                  <td>
                                    <span className={`emi-status-pill ${row.status === 'PAID' ? 'paid' : 'pending'}`}>
                                      {row.status === 'PAID' ? 'Paid' : row.status === 'OVERDUE' ? 'Overdue' : row.status === 'ONHOLD' ? 'On Hold' : 'Pending'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    ) : (
                      <div className="emi-schedule-empty">No EMI schedule available for this loan.</div>
                    )}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <div className="footer-actions">
                  {selectedTransaction.transactionType === 'LOAN_ON_HOLD' && (
                    <>
                      <button
                        className="footer-btn approve"
                        onClick={openApproveOnHoldModal}
                      >
                        <CheckCircle2 size={18} /> Approve Application
                      </button>
                      <button
                        className="footer-btn reject"
                        onClick={openRejectOnHoldModal}
                      >
                        <XCircle size={18} /> Decline Application
                      </button>
                    </>
                  )}
                  <button
                    className="footer-btn close"
                    onClick={() => {
                      setSelectedTransaction(null)
                      setShowOnHoldApproveForm(false)
                      setOnHoldApproveAmount('')
                      setOnHoldApproveRemark('')
                      setShowOnHoldRejectForm(false)
                      setOnHoldRejectRemark('')
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div >
        )
      }

      {/* ON HOLD Approve Modal */}
      {showOnHoldApproveForm && selectedTransaction && selectedTransaction.transactionType === 'LOAN_ON_HOLD' && (
        <div className="modal-overlay" onClick={() => {
          setShowOnHoldApproveForm(false)
          setOnHoldApproveAmount('')
          setOnHoldApproveRemark('')
        }}>
          <div
            className="modal-content glass animate-scale-up"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '500px' }}
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <CheckCircle2 size={20} style={{ color: 'var(--success)' }} />
                <h2>Approve On-Hold Loan</h2>
              </div>
              <button
                className="close-btn"
                onClick={() => {
                  setShowOnHoldApproveForm(false)
                  setOnHoldApproveAmount('')
                  setOnHoldApproveRemark('')
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div
                className="requested-amount-display"
                style={{
                  background: 'var(--gray-50)',
                  padding: '16px',
                  borderRadius: '8px',
                  marginBottom: '20px',
                  border: '1px solid var(--gray-100)',
                }}
              >
                <span
                  style={{
                    fontSize: '13px',
                    color: 'var(--gray-500)',
                    fontWeight: 600,
                    display: 'block',
                    marginBottom: '4px',
                  }}
                >
                  Requested Amount
                </span>
                <span
                  style={{
                    fontSize: '24px',
                    fontWeight: 800,
                    color: 'var(--gray-900)',
                  }}
                >
                  {formatCurrency(selectedTransaction.commissionAmount)}
                </span>
                {selectedTransaction.walletBalance !== undefined && (
                  <div
                    style={{
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--gray-100)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '13px',
                        color: 'var(--gray-500)',
                        fontWeight: 600,
                      }}
                    >
                      Udaan Wallet Balance
                    </span>
                    <span
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: '#059669',
                      }}
                    >
                      {formatCurrency(selectedTransaction.walletBalance)}
                    </span>
                  </div>
                )}
              </div>

              <div className="input-group">
                <label>Approved Amount</label>
                <input
                  type="number"
                  className="glass-input"
                  placeholder="Enter amount"
                  value={onHoldApproveAmount}
                  onChange={(e) => setOnHoldApproveAmount(e.target.value)}
                  autoFocus
                />
                <button
                  type="button"
                  className="btn-secondary"
                  style={{
                    marginTop: '10px',
                    fontSize: '14px',
                    padding: '10px 14px',
                    borderRadius: '6px',
                    border: '1px solid #1d4ed8',
                    background: '#2563eb',
                    color: '#ffffff',
                    display: 'block',
                    width: '100%',
                    fontWeight: 600,
                    textAlign: 'center',
                  }}
                  onClick={() => {
                    if (selectedTransaction) {
                      setOnHoldApproveAmount(String(selectedTransaction.commissionAmount || ''))
                    }
                  }}
                >
                  Set requested
                </button>
              </div>

              <div className="input-group">
                <label>Remarks / Message (Optional)</label>
                <textarea
                  className="glass-input"
                  placeholder="e.g. Approved with partial amount..."
                  value={onHoldApproveRemark}
                  onChange={(e) => setOnHoldApproveRemark(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setShowOnHoldApproveForm(false)
                    setOnHoldApproveAmount('')
                    setOnHoldApproveRemark('')
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={handleApproveOnHold}
                  style={{ background: 'var(--success)', color: 'white' }}
                >
                  Confirm Approval
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ON HOLD Reject Modal */}
      {showOnHoldRejectForm && selectedTransaction && selectedTransaction.transactionType === 'LOAN_ON_HOLD' && (
        <div className="modal-overlay" onClick={() => {
          setShowOnHoldRejectForm(false)
          setOnHoldRejectRemark('')
        }}>
          <div
            className="modal-content glass animate-scale-up"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '500px' }}
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <AlertTriangle size={20} className="text-red-500" style={{ color: 'var(--danger)' }} />
                <h2>Decline On-Hold Loan</h2>
              </div>
              <button
                className="close-btn"
                onClick={() => {
                  setShowOnHoldRejectForm(false)
                  setOnHoldRejectRemark('')
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              {selectedTransaction && (
                <div
                  className="requested-amount-display"
                  style={{
                    background: 'var(--gray-50)',
                    padding: '16px',
                    borderRadius: '8px',
                    marginBottom: '20px',
                    border: '1px solid var(--gray-100)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span
                      style={{
                        fontSize: '13px',
                        color: 'var(--gray-500)',
                        fontWeight: 600,
                      }}
                    >
                      Requested Amount
                    </span>
                    <span
                      style={{
                        fontSize: '16px',
                        fontWeight: 700,
                        color: 'var(--gray-900)',
                      }}
                    >
                      {formatCurrency(selectedTransaction.commissionAmount)}
                    </span>
                  </div>
                  {selectedTransaction.walletBalance !== undefined && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                      <span
                        style={{
                          fontSize: '13px',
                          color: 'var(--gray-500)',
                          fontWeight: 600,
                        }}
                      >
                        Udaan Wallet Balance
                      </span>
                      <span
                        style={{
                          fontSize: '16px',
                          fontWeight: 700,
                          color: '#059669',
                        }}
                      >
                        {formatCurrency(selectedTransaction.walletBalance)}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <p className="modal-description">
                Are you sure you want to decline this on-hold loan request? This action cannot be undone.
              </p>

              <div className="input-group">
                <label>Reason for rejection (Optional)</label>
                <textarea
                  className="glass-input"
                  placeholder="e.g. Insufficient eligibility, risk concerns..."
                  value={onHoldRejectRemark}
                  onChange={(e) => setOnHoldRejectRemark(e.target.value)}
                  rows={4}
                  autoFocus
                />
              </div>

              <div className="modal-actions-row">
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setShowOnHoldRejectForm(false)
                    setOnHoldRejectRemark('')
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn-danger"
                  onClick={handleRejectOnHold}
                >
                  Confirm Decline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setShowToast(false)}
          duration={3000}
        />
      )}
    </div >
  )
}

export default Transactions
