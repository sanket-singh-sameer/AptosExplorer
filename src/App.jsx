import { useState } from 'react'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('home')
  const [selectedTxHash, setSelectedTxHash] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [balance, setBalance] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setError('Please enter an account address')
      return
    }

    setLoading(true)
    setError(null)
    setBalance(null)
    setTransactions([])

    try {
      // Fetch balance
      const balanceResponse = await fetch(
        `https://api.testnet.aptoslabs.com/v1/accounts/${searchQuery}/balance/0x1::aptos_coin::AptosCoin`
      )

      if (!balanceResponse.ok) {
        throw new Error('Account not found or invalid address')
      }

      const balanceData = await balanceResponse.json()
      const rawBalance = balanceData || '0'
      const aptBalance = Number(rawBalance) / 100000000 // Convert Octas to APT
      setBalance(aptBalance)

      // Fetch transactions
      const txResponse = await fetch(
        `https://api.testnet.aptoslabs.com/v1/accounts/${searchQuery}/transactions`
      )

      if (txResponse.ok) {
        const txData = await txResponse.json()
        // Extract only transaction hashes
        const hashes = txData.map(tx => tx.hash)
        setTransactions(hashes)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const handleTransactionClick = (hash) => {
    setSelectedTxHash(hash)
    setCurrentPage('transaction')
  }

  const handleBackToHome = () => {
    setCurrentPage('home')
    setSelectedTxHash(null)
  }

  if (currentPage === 'transaction' && selectedTxHash) {
    return <TransactionDetails hash={selectedTxHash} onBack={handleBackToHome} />
  }

  return (
    <div className="explorer-container">
      <div className="explorer-content">
        <h1>🔍 Aptos Blockchain Explorer</h1>
        <p className="subtitle">Search for account balance on Aptos Testnet</p>
        
        <div className="search-box">
          <input
            type="text"
            className="search-input"
            placeholder="Enter account address (0x...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <button 
            className="search-button" 
            onClick={handleSearch}
            disabled={loading}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {error && (
          <div className="error-message">
            ❌ {error}
          </div>
        )}

        {balance !== null && (
          <>
            <div className="balance-result">
              <h2>Account Balance</h2>
              <div className="balance-amount">
                {balance.toLocaleString()} <span className="apt-unit">APT</span>
              </div>
              <div className="balance-address">
                {searchQuery}
              </div>
            </div>

            {transactions.length > 0 && (
              <div className="transactions-section">
                <h2>Transaction History</h2>
                <div className="transactions-list">
                  {transactions.map((hash, index) => (
                    <div 
                      key={index} 
                      className="transaction-item"
                      onClick={() => handleTransactionClick(hash)}
                    >
                      <span className="tx-number">#{index + 1}</span>
                      <span className="tx-hash">{hash}</span>
                      <span className="tx-arrow">→</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function TransactionDetails({ hash, onBack }) {
  const [txData, setTxData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useState(() => {
    const fetchTransactionDetails = async () => {
      try {
        const response = await fetch(
          `https://api.testnet.aptoslabs.com/v1/transactions/by_hash/${hash}`
        )

        if (!response.ok) {
          throw new Error('Transaction not found')
        }

        const data = await response.json()
        setTxData(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchTransactionDetails()
  }, [hash])

  const formatTimestamp = (timestamp) => {
    const date = new Date(parseInt(timestamp) / 1000)
    return date.toLocaleString()
  }

  const getTransferAmount = (events) => {
    const depositEvent = events?.find(e => e.type.includes('Deposit'))
    if (depositEvent?.data?.amount) {
      return (Number(depositEvent.data.amount) / 100000000).toLocaleString() + ' APT'
    }
    return 'N/A'
  }

  return (
    <div className="explorer-container">
      <div className="explorer-content">
        <button className="back-button" onClick={onBack}>
          ← Back to Explorer
        </button>
        
        <h1>📄 Transaction Details</h1>

        {loading && (
          <div className="loading-message">Loading transaction details...</div>
        )}

        {error && (
          <div className="error-message">❌ {error}</div>
        )}

        {txData && (
          <div className="tx-details-container">
            <div className="detail-card">
              <div className="detail-row">
                <span className="detail-label">Hash:</span>
                <span className="detail-value mono">{txData.hash}</span>
              </div>
              
              <div className="detail-row">
                <span className="detail-label">Status:</span>
                <span className={`detail-value status ${txData.success ? 'success' : 'failed'}`}>
                  {txData.success ? '✅ Success' : '❌ Failed'}
                </span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Version:</span>
                <span className="detail-value">{txData.version}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Sender:</span>
                <span className="detail-value mono">{txData.sender}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Timestamp:</span>
                <span className="detail-value">{formatTimestamp(txData.timestamp)}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Gas Used:</span>
                <span className="detail-value">{txData.gas_used}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">VM Status:</span>
                <span className="detail-value">{txData.vm_status}</span>
              </div>

              {txData.payload && (
                <>
                  <div className="detail-row">
                    <span className="detail-label">Function:</span>
                    <span className="detail-value mono">{txData.payload.function}</span>
                  </div>

                  {txData.payload.arguments && txData.payload.arguments.length > 0 && (
                    <div className="detail-row">
                      <span className="detail-label">Amount:</span>
                      <span className="detail-value highlight">
                        {getTransferAmount(txData.events)}
                      </span>
                    </div>
                  )}

                  {txData.payload.arguments && txData.payload.arguments.length > 0 && (
                    <div className="detail-row">
                      <span className="detail-label">Recipient:</span>
                      <span className="detail-value mono">{txData.payload.arguments[0]}</span>
                    </div>
                  )}
                </>
              )}

              {txData.events && txData.events.length > 0 && (
                <div className="detail-section">
                  <h3>Events ({txData.events.length})</h3>
                  <div className="events-list">
                    {txData.events.map((event, index) => (
                      <div key={index} className="event-item">
                        <div className="event-type">{event.type}</div>
                        {event.data && (
                          <pre className="event-data">
                            {JSON.stringify(event.data, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
