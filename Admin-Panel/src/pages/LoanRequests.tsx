import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { utils, writeFile } from 'xlsx'
import { motion, AnimatePresence } from 'framer-motion'
import {
  getAllLoanRequests,
  acceptLoanRequest,
  rejectLoanRequest,
  holdLoanRequest,
  CreditRequest
} from '../services/api'
import {
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Phone,
  Mail,
  Calendar,
  Filter,
  Loader2,
  Search,
  Download,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  ArrowUpDown,
  PauseCircle,
  Wallet,
  Clock,
  Rows,
  List
} from 'lucide-react'
import Toast, { ToastType } from '../components/ui/Toast' // Import Toast
import './LoanRequests.css'

type SortField = 'requestNumber' | 'userName' | 'requestedAmount' | 'walletBalance' | 'createdAt'
type SortOrder = 'asc' | 'desc'

const LoanRequests = () => {
  const [requests, setRequests] = useState<CreditRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  // New States
  const navigate = useNavigate()
  const [sortField, setSortField] = useState<SortField>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState<number>(() => {
    const saved = localStorage.getItem('loanRequests_itemsPerPage')
    return saved ? parseInt(saved) : 10
  })
  const [pageJumpInput, setPageJumpInput] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<CreditRequest | null>(null)
  const [nextRefreshIn, setNextRefreshIn] = useState<number>(60)

  // Reject Modal State
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [selectedRejectId, setSelectedRejectId] = useState<number | null>(null)
  const [rejectRemark, setRejectRemark] = useState('')

  // Approve Modal State
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [selectedApproveId, setSelectedApproveId] = useState<number | null>(null)
  const [approveAmount, setApproveAmount] = useState<string>('')
  const [approveRemark, setApproveRemark] = useState('')

  // OnHold Modal State
  const [onHoldModalOpen, setOnHoldModalOpen] = useState(false)
  const [selectedOnHoldId, setSelectedOnHoldId] = useState<number | null>(null)

  // Toast State
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  const showToast = (message: string, type: ToastType) => {
    setToast({ message, type })
  }

  const [showWalletBalance, setShowWalletBalance] = useState(false)

  // Filter States
  const [showFilters, setShowFilters] = useState(false)
  const [minAmount, setMinAmount] = useState<string>('')
  const [maxAmount, setMaxAmount] = useState<string>('')
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')
  const [selectedInstallments, setSelectedInstallments] = useState<number[]>([])

  // Pagination Toggle State
  const [paginationEnabled, setPaginationEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('loanRequests_paginationEnabled')
    return saved === null ? true : saved === 'true'
  })



  useEffect(() => {
    if (selectedRequest) {
      setShowWalletBalance(false)
    }
  }, [selectedRequest])

  // Save pagination preference to localStorage
  useEffect(() => {
    localStorage.setItem('loanRequests_paginationEnabled', String(paginationEnabled))
  }, [paginationEnabled])

  // Save items per page preference to localStorage
  useEffect(() => {
    localStorage.setItem('loanRequests_itemsPerPage', String(itemsPerPage))
  }, [itemsPerPage])


  const fetchRequests = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getAllLoanRequests()
      setRequests(data)
    } catch (err) {
      setError('Failed to fetch loan requests. Please try again.')
      console.error('Error fetching requests:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  // Auto-refresh loan requests every 60 seconds and show countdown
  useEffect(() => {
    // Reset countdown when component mounts
    setNextRefreshIn(60)

    const intervalId = setInterval(() => {
      setNextRefreshIn(prev => {
        if (prev <= 1) {
          // Time to refresh
          fetchRequests()
          return 60
        }
        return prev - 1
      })
    }, 1000) // update every second

    return () => clearInterval(intervalId)
  }, [])

  const filteredAndSortedRequests = useMemo(() => {
    let filtered = requests.filter(req => {
      const searchLower = searchQuery.toLowerCase()
      return (
        req.userName?.toLowerCase().includes(searchLower) ||
        req.userPhoneNumber?.toLowerCase().includes(searchLower) ||
        req.userEmail?.toLowerCase().includes(searchLower) ||
        req.requestNumber?.toLowerCase().includes(searchLower)
      )
    })

    // Filter by status - Show ONLY PENDING requests on this page
    filtered = filtered.filter(req => {
      const status = (req.status || '').toUpperCase().trim()
      return status === 'PENDING'
    })

    // Apply amount range filter
    if (minAmount) {
      const min = parseFloat(minAmount)
      if (!isNaN(min)) {
        filtered = filtered.filter(req => req.requestedAmount >= min)
      }
    }
    if (maxAmount) {
      const max = parseFloat(maxAmount)
      if (!isNaN(max)) {
        filtered = filtered.filter(req => req.requestedAmount <= max)
      }
    }

    // Apply date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom)
      filtered = filtered.filter(req => new Date(req.createdAt) >= fromDate)
    }
    if (dateTo) {
      const toDate = new Date(dateTo)
      toDate.setHours(23, 59, 59, 999) // Include the entire day
      filtered = filtered.filter(req => new Date(req.createdAt) <= toDate)
    }

    // Apply installments filter
    if (selectedInstallments.length > 0) {
      filtered = filtered.filter(req => {
        return selectedInstallments.includes(req.tenureMonths)
      })
    }

    return filtered.sort((a, b) => {
      const aValue = a[sortField as keyof CreditRequest]
      const bValue = b[sortField as keyof CreditRequest]

      if (aValue === undefined || bValue === undefined) return 0

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue)
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue
      }

      return 0
    })
  }, [requests, searchQuery, sortField, sortOrder, minAmount, maxAmount, dateFrom, dateTo, selectedInstallments])

  const selectedApproveRequest = selectedApproveId
    ? filteredAndSortedRequests.find(r => r.id === selectedApproveId) || null
    : null

  const selectedRejectRequest = selectedRejectId
    ? filteredAndSortedRequests.find(r => r.id === selectedRejectId) || null
    : null

  const selectedOnHoldRequest = selectedOnHoldId
    ? filteredAndSortedRequests.find(r => r.id === selectedOnHoldId) || null
    : null

  const paginatedRequests = useMemo(() => {
    if (!paginationEnabled) {
      return filteredAndSortedRequests
    }
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredAndSortedRequests.slice(startIndex, startIndex + itemsPerPage)
  }, [filteredAndSortedRequests, currentPage, paginationEnabled, itemsPerPage])

  const totalPages = Math.ceil(filteredAndSortedRequests.length / itemsPerPage)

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

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  const handleApproveClick = (request: CreditRequest) => {
    setSelectedApproveId(request.id)
    setApproveAmount('')
    setApproveRemark('')
    setApproveModalOpen(true)
    // Close detail modal if open
    setSelectedRequest(null)
  }

  const confirmApprove = async () => {
    if (!selectedApproveId) return

    const amount = parseFloat(approveAmount)
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid approval amount')
      return
    }

    try {
      await acceptLoanRequest(selectedApproveId, amount, approveRemark || 'Approved by admin')
      await fetchRequests() // Refresh the list after approval
      setApproveModalOpen(false)
      setSelectedApproveId(null)
      setApproveAmount('')
      setApproveRemark('')
      showToast('Loan request approved successfully', 'success')
      // Delay navigation slightly to let user see the toast
      setTimeout(() => navigate('/transactions'), 1500)
    } catch (err: any) {
      console.error('Error approving loan request:', err)
      const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to approve request'
      setError(null) // Clear global error if any, use toast instead
      showToast(`Failed to approve request: ${errorMessage}`, 'error')
    }
  }

  const handleReject = (id: number) => {
    setSelectedRejectId(id)
    setRejectModalOpen(true)
    setRejectRemark('')
  }

  const confirmReject = async () => {
    if (!selectedRejectId) return

    try {
      await rejectLoanRequest(selectedRejectId, rejectRemark || 'Rejected by admin')
      await fetchRequests()
      setRejectModalOpen(false)
      setSelectedRejectId(null)
      setRejectRemark('')
      // Close detail modal if open
      if (selectedRequest?.id === selectedRejectId) {
        setSelectedRequest(null)
      }
      showToast('Loan request rejected successfully', 'success')
    } catch (err: any) {
      console.error('Error rejecting loan request:', err)
      const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to reject request'
      setError(null)
      showToast(`Failed to reject request: ${errorMessage}`, 'error')
    }
  }

  const handleOnHoldClick = (id: number) => {
    setSelectedOnHoldId(id)
    setOnHoldModalOpen(true)
  }

  const confirmOnHold = async () => {
    if (!selectedOnHoldId) return

    try {
      // No admin note required for ON HOLD – send without message
      await holdLoanRequest(selectedOnHoldId)
      await fetchRequests()
      setOnHoldModalOpen(false)
      setSelectedOnHoldId(null)
      // Close detail modal if open
      if (selectedRequest?.id === selectedOnHoldId) {
        setSelectedRequest(null)
      }
      showToast('Loan request put on hold successfully', 'success')
    } catch (err: any) {
      console.error('Error putting loan request on hold:', err)
      const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to put request on hold'
      setError(null)
      showToast(`Failed to put request on hold: ${errorMessage}`, 'error')
    }
  }

  const handleClearFilters = () => {
    setMinAmount('')
    setMaxAmount('')
    setDateFrom('')
    setDateTo('')
    setSelectedInstallments([])
    setCurrentPage(1)
  }

  const handleInstallmentToggle = (value: number) => {
    setSelectedInstallments(prev =>
      prev.includes(value)
        ? prev.filter(v => v !== value)
        : [...prev, value]
    )
  }

  const getActiveFilterCount = () => {
    let count = 0
    if (minAmount) count++
    if (maxAmount) count++
    if (dateFrom) count++
    if (dateTo) count++
    if (selectedInstallments.length > 0) count++
    return count
  }

  const handleExport = () => {
    // Export only PENDING loan requests, sorted by current sort settings
    const pendingRequests = requests.filter(req => {
      const status = (req.status || '').toUpperCase().trim()
      return status === 'PENDING'
    })

    // Apply sorting
    const sortedPendingRequests = [...pendingRequests].sort((a, b) => {
      const aValue = a[sortField as keyof CreditRequest]
      const bValue = b[sortField as keyof CreditRequest]

      if (aValue === undefined || bValue === undefined) return 0

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue)
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue
      }

      if (aValue instanceof Date && bValue instanceof Date) {
        return sortOrder === 'asc' ? aValue.getTime() - bValue.getTime() : bValue.getTime() - aValue.getTime()
      }

      return 0
    })

    const dataToExport = sortedPendingRequests.map(req => ({
      'Request #': req.requestNumber,
      'User Name': req.userName,
      'Email': req.userEmail,
      'Phone': req.userPhoneNumber,
      'Requested Amount': req.requestedAmount,
      'Wallet Balance': req.walletBalance,
      'Purpose': req.purpose,
      'Status': req.status,
      'Date': new Date(req.createdAt).toLocaleString('en-IN')
    }))

    const ws = utils.json_to_sheet(dataToExport)
    const wb = utils.book_new()
    utils.book_append_sheet(wb, ws, 'Loan Requests')
    writeFile(wb, `LoanRequests_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      // Show up to 2 decimal places when needed, otherwise whole numbers
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusBadge = (status: string) => {
    const normalized = (status || '').toUpperCase()
    switch (status) {
      case 'PENDING':
        return <span className="status-badge pending">Pending</span>
      case 'ACCEPTED':
        return <span className="status-badge accepted">Approved</span>
      case 'REJECTED':
        return <span className="status-badge rejected">Rejected</span>
      case 'ONHOLD':
      case 'ON_HOLD':
        return <span className="status-badge pending">On Hold</span>
      default:
        // Fallback – show normalized status text
        return <span className="status-badge">{normalized || 'UNKNOWN'}</span>
    }
  }

  const stats = useMemo(() => {
    const pending = requests.filter(r => r.status === 'PENDING').length
    const accepted = requests.filter(r => r.status === 'ACCEPTED').length
    const rejected = requests.filter(r => r.status === 'REJECTED').length
    const processed = accepted + rejected

    const totalVolume = requests
      .filter(r => r.status === 'ACCEPTED')
      .reduce((sum, r) => sum + r.requestedAmount, 0)

    const totalRequests = requests.length

    const totalPendingVolume = requests
      .filter(r => r.status === 'PENDING')
      .reduce((sum, r) => sum + r.requestedAmount, 0)

    const approvalRate = processed > 0 ? (accepted / processed) * 100 : 0
    const averageLoan = accepted > 0 ? totalVolume / accepted : 0

    return { pending, accepted, rejected, totalVolume, totalRequests, totalPendingVolume, approvalRate, averageLoan }
  }, [requests])

  return (
    <div className="loan-requests-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-content">
          <h1>Loan Requests</h1>
          <p>Manage and review loan applications from users</p>
        </div>
        <div className="header-actions">
          <div className="auto-refresh-indicator">
            <span className="auto-refresh-label">Auto-refresh</span>
            <span className="auto-refresh-badge">
              in {nextRefreshIn}s
            </span>
          </div>
          <button className="refresh-btn" onClick={handleExport} title="Export to Excel">
            <Download size={18} />
            Export
          </button>
          <button
            className="refresh-btn"
            onClick={() => fetchRequests()}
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
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-label">Pending Requests</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="toolbar-section">
        <div className="filters-row">
          <div className="search-box glass">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search users or requests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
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
          >
            <Filter size={18} />
            Filters
            {getActiveFilterCount() > 0 && (
              <span className="filter-badge">{getActiveFilterCount()}</span>
            )}
            <ChevronDown
              size={16}
              className={`chevron-icon ${showFilters ? 'rotated' : ''}`}
            />
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              className="filter-panel glass"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="filter-grid">
                {/* Amount Range Filter */}
                <div className="filter-group">
                  <label className="filter-label">
                    <Wallet size={16} />
                    Amount Range
                  </label>
                  <div className="filter-input-row">
                    <input
                      type="number"
                      className="filter-input"
                      placeholder="Min amount"
                      value={minAmount}
                      onChange={(e) => setMinAmount(e.target.value)}
                    />
                    <span className="separator">—</span>
                    <input
                      type="number"
                      className="filter-input"
                      placeholder="Max amount"
                      value={maxAmount}
                      onChange={(e) => setMaxAmount(e.target.value)}
                    />
                  </div>
                </div>

                {/* Date Range Filter */}
                <div className="filter-group">
                  <label className="filter-label">
                    <Calendar size={16} />
                    Date Range
                  </label>
                  <div className="filter-input-row">
                    <input
                      type="date"
                      className="filter-input"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                    <span className="separator">—</span>
                    <input
                      type="date"
                      className="filter-input"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </div>

                {/* Installments Filter */}
                <div className="filter-group">
                  <label className="filter-label">
                    <Clock size={16} />
                    Installments
                  </label>
                  <div className="installment-chips">
                    {[3, 6, 12, 24].map(months => (
                      <button
                        key={months}
                        className={`installment-chip ${selectedInstallments.includes(months) ? 'active' : ''}`}
                        onClick={() => handleInstallmentToggle(months)}
                      >
                        {months} months
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filter Actions */}
              {getActiveFilterCount() > 0 && (
                <div className="filter-actions">
                  <button
                    className="clear-filters-btn"
                    onClick={handleClearFilters}
                  >
                    <XCircle size={16} />
                    Clear All Filters
                  </button>
                  <span className="filter-count-text">
                    {getActiveFilterCount()} filter{getActiveFilterCount() > 1 ? 's' : ''} active
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="error-alert animate-fade-in shadow-lg">
          <AlertTriangle size={20} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* View Summary Indicator */}
      {filteredAndSortedRequests.length > 0 && (
        <div className="view-summary">
          {paginationEnabled ? (
            <>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredAndSortedRequests.length)}-{Math.min(currentPage * itemsPerPage, filteredAndSortedRequests.length)} of {filteredAndSortedRequests.length} pending {filteredAndSortedRequests.length === 1 ? 'request' : 'requests'}
            </>
          ) : (
            <>
              Showing all {filteredAndSortedRequests.length} pending {filteredAndSortedRequests.length === 1 ? 'request' : 'requests'}
            </>
          )}
        </div>
      )}

      {/* Table Container */}
      <div className="table-container premium-card">
        {loading ? (
          <div className="loading-state">
            <Loader2 size={40} className="animate-spin" />
            <p>Loading loan requests...</p>
          </div>
        ) : filteredAndSortedRequests.length === 0 ? (
          <div className="empty-state">
            <Filter size={48} />
            <h3>No loan requests found</h3>
            <p>There are no loan requests matching your criteria</p>
          </div>
        ) : (
          <>
            <table className="requests-table desktop-table">
              <thead>
                <tr>
                  <th>
                    <div className="th-content">Loan ID</div>
                  </th>
                  <th>
                    <div className="th-content">User ID</div>
                  </th>
                  <th onClick={() => handleSort('userName')} className="sortable">
                    <div className="th-content">
                      Name {sortField === 'userName' ? (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />) : <ArrowUpDown size={12} className="sort-icon-placeholder" />}
                    </div>
                  </th>
                  <th onClick={() => handleSort('requestedAmount')} className="sortable">
                    <div className="th-content">
                      Loan Amount {sortField === 'requestedAmount' ? (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />) : <ArrowUpDown size={12} className="sort-icon-placeholder" />}
                    </div>
                  </th>
                  <th>
                    <div className="th-content">No. of Installments</div>
                  </th>
                  <th>
                    <div className="th-content">Monthly EMI</div>
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode='sync'>
                  {paginatedRequests.map((request) => {
                    // Calculate values for installments and EMI
                    const numInstallments = request.tenureMonths
                    const monthlyEmi = request.requestedAmount / numInstallments

                    return (
                      <motion.tr
                        key={request.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => setSelectedRequest(request)}
                        style={{ cursor: 'pointer' }}
                        className="clickable-row"
                      >
                        <td><span className="loan-id">{request.id}</span></td>
                        <td><span className="user-id">{request.userId}</span></td>
                        <td>
                          <div className="user-details-row">
                            <div className="user-avatar">{request.userName?.charAt(0) || 'U'}</div>
                            <span className="user-name">{request.userName || 'N/A'}</span>
                          </div>
                        </td>
                        <td>
                          <span className="amount requested">{formatCurrency(request.requestedAmount)}</span>
                        </td>
                        <td>
                          <span className="installments">{numInstallments}</span>
                        </td>
                        <td>
                          <span className="amount emi">{formatCurrency(monthlyEmi)}</span>
                        </td>
                        <td>
                          <div className="actions-cell">
                            <div className="action-buttons">
                              <button
                                className="icon-btn view has-tooltip"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRequest(request);
                                }}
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

            {/* Mobile Card View */}
            <div className="mobile-cards">
              <AnimatePresence mode='popLayout'>
                {paginatedRequests.map((request) => (
                  <motion.div
                    key={request.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="request-card premium-card"
                    onClick={() => setSelectedRequest(request)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="card-header">
                      <span className="loan-id-mobile">Loan #{request.id}</span>
                      <span className="request-number">{request.requestNumber}</span>
                      {getStatusBadge(request.status)}
                    </div>
                    <div className="card-body">
                      <div className="user-row-mobile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <h3 className="user-name" style={{ margin: 0 }}>{request.userName || 'N/A'}</h3>
                        <Eye size={18} style={{ opacity: 0.5, color: 'var(--gray-400)' }} />
                      </div>
                      <div className="amount-row-simple">
                        <span className="amount-label">Requested:</span>
                        <span className="amount requested">{formatCurrency(request.requestedAmount)}</span>
                      </div>
                      <div className="date-row">
                        <Calendar size={14} />
                        <span>{formatDate(request.createdAt)}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>

      {/* Pagination Controls */}
      {paginationEnabled && filteredAndSortedRequests.length > 0 && (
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


      {/* Detailed Modal */}
      {selectedRequest && (
        <div className="modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <div className="modal-badges">
                  <span className="loan-id-badge">Loan #{selectedRequest.id}</span>
                  <div className="request-badge">Request #{selectedRequest.requestNumber}</div>
                </div>
                <h2>Loan Application</h2>
              </div>
              <button className="close-btn" onClick={() => setSelectedRequest(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="modal-grid">
                <div className="modal-section user-section">
                  <div className="section-header">
                    <div className="header-icon"><Mail size={18} /></div>
                    <h3>User Profile</h3>
                  </div>
                  <div className="detail-card">
                    <div className="detail-row">
                      <span className="label">Full Name</span>
                      <span className="value">{selectedRequest.userName}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Email Address</span>
                      <span className="value">{selectedRequest.userEmail}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Contact Number</span>
                      <span className="value">
                        <Phone size={14} /> {selectedRequest.userPhoneNumber || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="modal-section amount-section">
                  <div className="section-header">
                    <div className="header-icon"><TrendingUp size={18} /></div>
                    <h3>Loan Details</h3>
                  </div>
                  <div className="detail-card">
                    <div className="detail-row highlight">
                      <span className="label">Requested Amount</span>
                      <span className="value amount requested">{formatCurrency(selectedRequest.requestedAmount)}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Loan Purpose</span>
                      <span className="value">{selectedRequest.purpose || 'N/A'}</span>
                    </div>

                    <div className="detail-row" style={{ marginTop: '16px', borderTop: '1px solid var(--gray-100)', paddingTop: '16px' }}>
                      {!showWalletBalance ? (
                        <button
                          className="action-btn-small"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            fontSize: '14px'
                          }}
                          onClick={() => setShowWalletBalance(true)}
                        >
                          <Wallet size={16} style={{ marginRight: '8px' }} />
                          Check Udaan Wallet Balance
                        </button>
                      ) : (
                        <>
                          <span className="label">Udaan Wallet Balance</span>
                          <span className="value highlight-green animate-fade-in" style={{ color: '#059669', fontSize: '16px' }}>{formatCurrency(selectedRequest.walletBalance)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {selectedRequest.remarks && (
                  <div className="modal-section remarks-section">
                    <div className="section-header">
                      <h3>Decision Remarks</h3>
                    </div>
                    <div className="remarks-box">
                      <p>{selectedRequest.remarks}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <div className="footer-actions">
                {(['PENDING', 'ONHOLD', 'ON_HOLD'] as string[]).includes((selectedRequest.status || '').toUpperCase()) && (
                  <>
                    {(selectedRequest.status || '').toUpperCase() === 'PENDING' && (
                      <button
                        className="footer-btn hold"
                        style={{ background: '#f59e0b', color: 'white', marginRight: 'auto' }}
                        onClick={() => { handleOnHoldClick(selectedRequest.id); }}
                      >
                        <PauseCircle size={18} /> On Hold
                      </button>
                    )}
                    <button className="footer-btn approve" onClick={() => { handleApproveClick(selectedRequest); }}>
                      <CheckCircle size={18} /> Approve Application
                    </button>
                    <button className="footer-btn reject" onClick={() => { handleReject(selectedRequest.id); setSelectedRequest(null); }}>
                      <XCircle size={18} /> Decline Application
                    </button>
                  </>
                )}
                <button className="footer-btn close" onClick={() => setSelectedRequest(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectModalOpen && (
        <div className="modal-overlay" onClick={() => setRejectModalOpen(false)}>
          <div className="modal-content glass animate-scale-up" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <div className="modal-title-row">
                <AlertTriangle size={20} className="text-red-500" style={{ color: 'var(--danger)' }} />
                <h2>Decline Loan Request</h2>
              </div>
              <button className="close-btn" onClick={() => setRejectModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              {selectedRejectRequest && (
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
                      {formatCurrency(selectedRejectRequest.requestedAmount)}
                    </span>
                  </div>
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
                      {formatCurrency(selectedRejectRequest.walletBalance)}
                    </span>
                  </div>
                </div>
              )}
              <p className="modal-description">
                Are you sure you want to decline this loan request? This action cannot be undone.
              </p>

              <div className="input-group">
                <label>Reason for rejection (Optional)</label>
                <textarea
                  className="glass-input"
                  placeholder="e.g. Insufficient wallet balance, suspicious activity..."
                  value={rejectRemark}
                  onChange={(e) => setRejectRemark(e.target.value)}
                  rows={4}
                  autoFocus
                />
              </div>

              <div className="modal-actions-row">
                <button
                  className="btn-secondary"
                  onClick={() => setRejectModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn-danger"
                  onClick={confirmReject}
                >
                  Decline Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {approveModalOpen && (
        <div className="modal-overlay" onClick={() => setApproveModalOpen(false)}>
          <div className="modal-content glass animate-scale-up" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <div className="modal-title-row">
                <CheckCircle size={20} style={{ color: 'var(--success)' }} />
                <h2>Approve Loan Request</h2>
              </div>
              <button className="close-btn" onClick={() => setApproveModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">

              <div className="requested-amount-display" style={{
                background: 'var(--gray-50)',
                padding: '16px',
                borderRadius: '8px',
                marginBottom: '20px',
                border: '1px solid var(--gray-100)'
              }}>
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
                <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gray-900)' }}>
                  {selectedApproveRequest ? formatCurrency(selectedApproveRequest.requestedAmount) : 'N/A'}
                </span>
                {selectedApproveRequest && (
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
                      {formatCurrency(selectedApproveRequest.walletBalance)}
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
                  value={approveAmount}
                  onChange={(e) => setApproveAmount(e.target.value)}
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
                    const req = filteredAndSortedRequests.find(r => r.id === selectedApproveId)
                    if (req) setApproveAmount(String(req.requestedAmount))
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
                  value={approveRemark}
                  onChange={(e) => setApproveRemark(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  className="btn-secondary"
                  onClick={() => setApproveModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={confirmApprove}
                  style={{ background: 'var(--success)', color: 'white' }}
                >
                  Accept Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OnHold Modal */}
      {onHoldModalOpen && (
        <div className="modal-overlay" onClick={() => setOnHoldModalOpen(false)}>
          <div className="modal-content glass animate-scale-up" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <div className="modal-title-row">
                <PauseCircle size={20} style={{ color: '#f59e0b' }} />
                <h2>Put Loan Request On Hold</h2>
              </div>
              <button className="close-btn" onClick={() => setOnHoldModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              {selectedOnHoldRequest && (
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
                      {formatCurrency(selectedOnHoldRequest.requestedAmount)}
                    </span>
                  </div>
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
                      {formatCurrency(selectedOnHoldRequest.walletBalance)}
                    </span>
                  </div>
                </div>
              )}
              <p className="modal-description">
                This will temporarily pause the loan request. You can approve or reject it later from this panel.
              </p>

              <div className="modal-actions-row">
                <button
                  className="btn-secondary"
                  onClick={() => setOnHoldModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={confirmOnHold}
                  style={{ background: '#f59e0b', color: 'white' }}
                >
                  Put On Hold
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

export default LoanRequests
