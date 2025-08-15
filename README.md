# VPS Streamer - Bảng điều khiển Livestream 24/7

Đây là một dự án full-stack cho phép bạn quản lý và phát nhiều luồng livestream 24/7 lên các nền tảng như YouTube, Facebook, v.v., ngay từ một giao diện web duy nhất.

Kiến trúc bao gồm:
- **Frontend:** Một giao diện React (Vite + TypeScript) để bạn điều khiển mọi thứ.
- **Backend:** Một server Node.js (Express + TypeScript) chạy trên VPS của bạn để quản lý các tiến trình stream bằng FFmpeg.

---

## Yêu cầu trên VPS

Trước khi bắt đầu, hãy chắc chắn VPS của bạn (khuyến nghị Ubuntu/Debian) đã cài đặt các công cụ sau:

1.  **Node.js và npm:** Để chạy cả backend và build frontend.
    ```bash
    # Sử dụng nvm để cài đặt là tốt nhất
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.1/install.sh | bash
    export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh"
    nvm install --lts
    nvm use --lts
    ```

2.  **FFmpeg:** Công cụ cốt lõi để xử lý và phát video/audio.
    ```bash
    sudo apt update
    sudo apt install ffmpeg -y
    ```
    
3.  **Git:** Để lấy mã nguồn về.
    ```bash
    sudo apt install git -y
    ```

---
## Quản lý Media

Ứng dụng cho phép bạn **tải file media (video, audio) trực tiếp từ trình duyệt** lên VPS.

**Bước 1: Tạo thư mục chứa Media**
Trên VPS của bạn, hãy tạo một thư mục để chứa tất cả các file video và audio. Chúng tôi khuyến nghị đường dẫn sau và cấp quyền ghi cho nó:
```bash
sudo mkdir -p /opt/vps-streamer/media
sudo chmod -R 777 /opt/vps-streamer/media 
# Chú ý: chmod 777 là cách đơn giản, trong môi trường production thực tế, bạn nên quản lý quyền chặt chẽ hơn.
```

**Bước 2: Tải file lên từ giao diện web**
Mở giao diện web, vào mục "Thư viện Media". Bạn sẽ thấy một khu vực để kéo-thả hoặc chọn file từ máy tính. Bạn có thể chọn nhiều file cùng lúc. Hệ thống sẽ tự động tải chúng lên thư mục media trên VPS và thêm vào thư viện của bạn.

---

## Hướng dẫn Cài đặt & Chạy

### 1. Lấy mã nguồn về VPS

```bash
git clone <URL_REPOSITORY_CUA_BAN> vps-streamer
cd vps-streamer
```

### 2. Cài đặt và Chạy Backend

Backend là "bộ não" xử lý mọi logic. Nó phải được chạy liên tục trên VPS.

```bash
# Di chuyển vào thư mục backend
cd backend

# Cài đặt các gói phụ thuộc
npm install

# Build mã nguồn TypeScript sang JavaScript
npm run build

# (Khuyến nghị) Sử dụng PM2 để chạy server ngầm và tự khởi động lại
npm install pm2 -g
pm2 start dist/server.js --name vps-streamer-backend

# (Cách khác) Chạy trực tiếp
# npm start 
```
Mặc định, backend sẽ chạy ở cổng `4000`.

### 3. Cài đặt và Build Frontend

Frontend là giao diện web bạn sẽ truy cập. Chúng ta cần build nó thành các file HTML/JS/CSS tĩnh.

```bash
# Từ thư mục gốc của dự án (vps-streamer)
# Cài đặt các gói phụ thuộc
npm install

# Mở file services/api.ts và thay đổi API_BASE_URL
# Thay 'http://localhost:4000' bằng 'http://<ĐỊA_CHỈ_IP_VPS_CỦA_BẠN>:4000'
nano services/api.ts

# Build project
npm run build
```
Sau khi build, bạn sẽ có một thư mục `dist` chứa ứng dụng web của bạn.

### 4. Cấu hình Web Server (Nginx)

Để truy cập giao diện từ internet, bạn cần một web server như Nginx để phục vụ các file tĩnh trong thư mục `dist` vừa tạo.

```bash
# Cài đặt Nginx
sudo apt install nginx -y

# Tạo file cấu hình mới
sudo nano /etc/nginx/sites-available/vps-streamer

# Dán nội dung sau vào file (thay your_domain_or_ip):
server {
    listen 80;
    server_name your_domain_or_ip;

    client_max_body_size 10G; # Cho phép upload file lớn

    root /path/to/your/vps-streamer/dist; # <-- THAY ĐƯỜNG DẪN NÀY
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Chuyển tiếp các yêu cầu API đến backend
    location /api/ {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Kích hoạt cấu hình
sudo ln -s /etc/nginx/sites-available/vps-streamer /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Kiểm tra và khởi động lại Nginx
sudo nginx -t
sudo systemctl restart nginx
```

**Hoàn tất!** Bây giờ bạn có thể truy cập `http://your_domain_or_ip` để sử dụng bảng điều khiển.