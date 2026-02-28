import axios from 'axios';

const API_URL = 'http://localhost:8080/api/convert';

/**
 * Chuyển đổi PDF sang DOCX sử dụng backend Spring Boot
 * @param {File} file - File PDF cần chuyển đổi
 * @param {Function} onProgress - Callback để cập nhật tiến trình
 * @returns {Promise<Object>} - URL và tên file để download
 */
export const convertPdfToWord = async (file, onProgress) => {
  try {
    // Bước 1: Khởi tạo
    onProgress(10, 'Đang chuẩn bị...');

    // Tạo FormData để upload file
    const formData = new FormData();
    formData.append('file', file);

    // Bước 2: Upload và chuyển đổi
    onProgress(30, 'Đang upload file...');

    const response = await axios.post(`${API_URL}/pdf-to-word`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      responseType: 'blob', // Nhận response dưới dạng blob
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 50) / progressEvent.total);
        onProgress(30 + percentCompleted, 'Đang upload và chuyển đổi...');
      },
    });

    // Bước 3: Xử lý kết quả
    onProgress(90, 'Hoàn tất...');

    // Tạo blob URL để download
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const downloadUrl = window.URL.createObjectURL(blob);

    // Lấy tên file từ response headers hoặc tạo tên mặc định
    const contentDisposition = response.headers['content-disposition'];
    let filename = 'converted_document.docx';
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1];
      }
    } else {
      // Tạo tên file từ tên file PDF gốc
      const originalName = file.name.replace(/\.pdf$/i, '');
      filename = `${originalName}.docx`;
    }

    onProgress(100, 'Hoàn thành!');

    return {
      downloadUrl,
      filename,
    };
  } catch (error) {
    console.error('Conversion Error:', error);

    if (error.response) {
      // Lỗi từ server
      if (error.response.data instanceof Blob) {
        // Nếu response là blob, convert sang text để đọc error message
        const text = await error.response.data.text();
        try {
          const errorData = JSON.parse(text);
          throw new Error(errorData.error || 'Lỗi từ server');
        } catch (e) {
          throw new Error('Có lỗi xảy ra khi chuyển đổi file');
        }
      } else {
        const errorMessage = error.response.data?.error || 'Lỗi từ server';
        throw new Error(errorMessage);
      }
    } else if (error.request) {
      // Không nhận được response
      throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra xem backend đã chạy chưa.');
    } else {
      // Lỗi khác
      throw new Error(error.message || 'Có lỗi xảy ra trong quá trình chuyển đổi');
    }
  }
};

/**
 * Kiểm tra server có hoạt động không
 * @returns {Promise<boolean>}
 */
export const checkServerHealth = async () => {
  try {
    const response = await axios.get(`${API_URL}/health`);
    return response.data.status === 'OK';
  } catch (error) {
    console.error('Server health check failed:', error);
    return false;
  }
};
