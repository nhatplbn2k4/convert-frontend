import axios from 'axios';

const API_KEY = import.meta.env.VITE_CLOUDCONVERT_API_KEY;
const API_URL = 'https://api.cloudconvert.com/v2';

// Tạo axios instance với cấu hình mặc định
const apiClient = axios.create({
    baseURL: API_URL,
    headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
    },
});

/**
 * Chuyển đổi PDF sang DOCX
 * @param {File} file - File PDF cần chuyển đổi
 * @param {Function} onProgress - Callback để cập nhật tiến trình
 * @returns {Promise<string>} - URL để download file DOCX
 */
export const convertPdfToWord = async (file, onProgress) => {
    try {
        // Bước 1: Tạo job chuyển đổi
        onProgress(10, 'Đang khởi tạo...');
        const jobResponse = await apiClient.post('/jobs', {
            tasks: {
                'import-my-file': {
                    operation: 'import/upload',
                },
                'convert-my-file': {
                    operation: 'convert',
                    input: 'import-my-file',
                    output_format: 'docx',
                },
                'export-my-file': {
                    operation: 'export/url',
                    input: 'convert-my-file',
                },
            },
            tag: 'pdf-to-word-converter',
        });

        const jobId = jobResponse.data.data.id;
        const uploadTask = jobResponse.data.data.tasks.find(
            task => task.operation === 'import/upload'
        );

        // Bước 2: Upload file PDF
        onProgress(30, 'Đang upload file...');
        const uploadUrl = uploadTask.result.form.url;
        const uploadParameters = uploadTask.result.form.parameters;

        const formData = new FormData();
        Object.keys(uploadParameters).forEach(key => {
            formData.append(key, uploadParameters[key]);
        });
        formData.append('file', file);

        await axios.post(uploadUrl, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        // Bước 3: Chờ job hoàn thành
        onProgress(50, 'Đang chuyển đổi...');
        let jobStatus = 'processing';
        let finalJobData = null;

        while (jobStatus === 'processing' || jobStatus === 'waiting') {
            await new Promise(resolve => setTimeout(resolve, 2000)); // Đợi 2 giây

            const statusResponse = await apiClient.get(`/jobs/${jobId}`);
            jobStatus = statusResponse.data.data.status;
            finalJobData = statusResponse.data.data;

            if (jobStatus === 'processing') {
                onProgress(70, 'Đang xử lý...');
            }
        }

        if (jobStatus === 'error') {
            const errorTask = finalJobData.tasks.find(task => task.status === 'error');
            const errorMessage = errorTask?.message || 'Có lỗi xảy ra trong quá trình chuyển đổi';
            throw new Error(errorMessage);
        }

        // Bước 4: Lấy link download
        onProgress(90, 'Hoàn tất...');
        const exportTask = finalJobData.tasks.find(
            task => task.operation === 'export/url'
        );

        if (!exportTask || !exportTask.result || !exportTask.result.files) {
            throw new Error('Không thể lấy link download');
        }

        const downloadUrl = exportTask.result.files[0].url;
        onProgress(100, 'Hoàn thành!');

        return {
            downloadUrl,
            filename: exportTask.result.files[0].filename,
        };
    } catch (error) {
        console.error('CloudConvert Error:', error);

        if (error.response) {
            // Lỗi từ API
            const errorData = error.response.data;
            let errorMessage = 'Lỗi từ CloudConvert API';

            if (errorData.message) {
                errorMessage = errorData.message;
            }

            // Kiểm tra lỗi scope
            if (errorData.code === 'INVALID_SCOPE' || errorMessage.includes('scope')) {
                errorMessage = 'API Key không có đủ quyền. Vui lòng tạo API key mới với đầy đủ scopes tại: https://cloudconvert.com/dashboard/api/v2/keys';
            }

            throw new Error(errorMessage);
        } else if (error.request) {
            // Không nhận được response
            throw new Error('Không thể kết nối đến CloudConvert. Vui lòng kiểm tra kết nối internet.');
        } else {
            // Lỗi khác
            throw new Error(error.message || 'Có lỗi xảy ra trong quá trình chuyển đổi');
        }
    }
};

/**
 * Kiểm tra API key có hợp lệ không
 * @returns {Promise<boolean>}
 */
export const validateApiKey = async () => {
    try {
        await apiClient.get('/users/me');
        return true;
    } catch (error) {
        console.error('API Key không hợp lệ:', error);
        return false;
    }
};
