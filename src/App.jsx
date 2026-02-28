import { useState } from 'react'
import './App.css'
import { convertPdfToWord } from './services/pdfConvertService'
import mammoth from 'mammoth'
import { FaFilePdf, FaFileWord, FaExchangeAlt, FaFolder, FaDownload, FaEye, FaTimes, FaRedo, FaRocket, FaExclamationTriangle, FaCheckCircle, FaInfoCircle } from 'react-icons/fa'
import { HiOutlineDocumentText } from 'react-icons/hi'
import { BiStats } from 'react-icons/bi'

function App() {
  const [selectedFile, setSelectedFile] = useState(null)
  const [converting, setConverting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressMessage, setProgressMessage] = useState('')
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [downloadFilename, setDownloadFilename] = useState(null)
  const [error, setError] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [loadingPreview, setLoadingPreview] = useState(false)

  const handleFileSelect = (event) => {
    const file = event.target.files[0]
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file)
      setError(null)
      setDownloadUrl(null)
    } else {
      setError('Vui lòng chọn file PDF hợp lệ')
      setSelectedFile(null)
    }
  }

  const handleConvert = async () => {
    if (!selectedFile) {
      setError('Vui lòng chọn file PDF trước')
      return
    }

    setConverting(true)
    setProgress(0)
    setProgressMessage('')
    setError(null)
    setDownloadUrl(null)

    try {
      // Callback để cập nhật tiến trình
      const onProgress = (percent, message) => {
        setProgress(percent)
        setProgressMessage(message)
      }

      // Gọi API CloudConvert để chuyển đổi
      const result = await convertPdfToWord(selectedFile, onProgress)

      // Lưu URL và tên file để download
      setDownloadUrl(result.downloadUrl)
      setDownloadFilename(result.filename)
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra trong quá trình chuyển đổi')
      setProgress(0)
      setProgressMessage('')
    } finally {
      setConverting(false)
    }
  }

  const handleReset = () => {
    setSelectedFile(null)
    setConverting(false)
    setProgress(0)
    setProgressMessage('')
    setDownloadUrl(null)
    setDownloadFilename(null)
    setError(null)
    setShowPreview(false)
    setPreviewHtml('')
  }

  const handlePreview = async () => {
    if (!downloadUrl) return

    setLoadingPreview(true)
    try {
      // Fetch blob từ URL
      const response = await fetch(downloadUrl)
      const arrayBuffer = await response.arrayBuffer()

      // Convert Word sang HTML sử dụng Mammoth.js
      const result = await mammoth.convertToHtml({ arrayBuffer })
      setPreviewHtml(result.value)
      setShowPreview(true)
    } catch (err) {
      console.error('Preview error:', err)
      setError('Không thể xem trước file. Vui lòng download để xem.')
    } finally {
      setLoadingPreview(false)
    }
  }

  const closePreview = () => {
    setShowPreview(false)
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-icon">
          <FaExchangeAlt />
        </div>
        <h1>PDF to Word Converter</h1>
        <p>Chuyển đổi file PDF sang Word dễ dàng và nhanh chóng</p>
      </header>

      <main className="converter-container">
        <div className="upload-section">
          <div className="file-input-wrapper">
            <input
              type="file"
              id="file-input"
              accept=".pdf"
              onChange={handleFileSelect}
              disabled={converting}
            />
            <label htmlFor="file-input" className="file-input-label">
              <FaFolder className="label-icon" />
              <span>{selectedFile ? 'Chọn file khác' : 'Chọn file PDF'}</span>
            </label>
          </div>

          {selectedFile && (
            <div className="file-info">
              <div className="file-info-item">
                <HiOutlineDocumentText className="info-icon" />
                <span>File đã chọn: <strong>{selectedFile.name}</strong></span>
              </div>
              <div className="file-info-item">
                <BiStats className="info-icon" />
                <span>Kích thước: <strong>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</strong></span>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="error-message">
            <FaExclamationTriangle className="error-icon" />
            <span>{error}</span>
          </div>
        )}

        {converting && (
          <div className="progress-section">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p>{progressMessage} {progress}%</p>
          </div>
        )}

        <div className="action-buttons">
          <button
            className="convert-btn"
            onClick={handleConvert}
            disabled={!selectedFile || converting}
          >
            <FaRocket className="btn-icon" />
            <span>{converting ? 'Đang chuyển đổi...' : 'Chuyển đổi sang Word'}</span>
          </button>
        </div>

        {downloadUrl && !error && (
          <div className="download-section">
            <div className="success-message">
              <FaCheckCircle className="success-icon" />
              <span>Chuyển đổi thành công!</span>
            </div>
            <p className="download-filename">
              <FaFileWord className="file-icon" />
              {downloadFilename}
            </p>
            <div className="download-actions">
              <button
                onClick={handlePreview}
                className="preview-btn"
                disabled={loadingPreview}
              >
                <FaEye className="btn-icon" />
                <span>{loadingPreview ? 'Đang tải...' : 'Xem trước'}</span>
              </button>
              <a
                href={downloadUrl}
                download={downloadFilename}
                className="download-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaDownload className="btn-icon" />
                <span>Download file Word</span>
              </a>
            </div>
            <div className="preview-note">
              <FaInfoCircle className="info-icon" />
              <span>Xem trước có thể không hiển thị chính xác hoàn toàn. Download để xem chính xác 100%.</span>
            </div>
          </div>
        )}
      </main>

      {/* Modal xem trước */}
      {showPreview && (
        <div className="preview-modal" onClick={closePreview}>
          <div className="preview-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="preview-modal-header">
              <h3>
                <FaEye className="modal-icon" />
                Xem trước: {downloadFilename}
              </h3>
              <button className="close-btn" onClick={closePreview}>
                <FaTimes />
              </button>
            </div>
            <div className="preview-modal-body">
              <div
                className="word-preview-content"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
            <div className="preview-modal-footer">
              <button className="close-preview-btn" onClick={closePreview}>
                <FaTimes className="btn-icon" />
                <span>Đóng</span>
              </button>
              <a
                href={downloadUrl}
                download={downloadFilename}
                className="download-from-preview-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaDownload className="btn-icon" />
                <span>Download</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
