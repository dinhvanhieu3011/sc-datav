<div align="center">
  <h1>Màn hình trực quan hóa dữ liệu (Data Visualization Dashboard)</h1>
  <p>Dự án màn hình trực quan hóa bản đồ 3D dựa trên Three.js + React 19 + ECharts</p>
  <p>Bao gồm nhiều tính năng phong phú như render bản đồ 3D, đường bay theo đường viền, hiệu ứng quét sáng cạnh bên, liên kết nhiều biểu đồ, v.v.</p>
</div>


## Tính năng

1. **Trực quan hóa bản đồ 3D**: Render bản đồ 3D dựa trên Three.js, hiệu ứng hoạt họa đường bay theo đường viền, hiệu ứng quét sáng cạnh bên
2. **Hiển thị bản đồ cấp tỉnh**: Tái hiện chính xác đường viền địa lý của tỉnh Tứ Xuyên
3. **Liên kết nhiều biểu đồ**: Nhiều dạng trực quan hóa dữ liệu như biểu đồ cột, biểu đồ đường, v.v.
4. **Thiết kế đáp ứng (responsive)**: Hỗ trợ tự thích ứng với nhiều kích thước màn hình
5. **Bảng điều chỉnh thời gian thực**: Sử dụng Leva để điều chỉnh tham số theo thời gian thực

## Công nghệ sử dụng

Đây là một ứng dụng màn hình trực quan hóa dữ liệu dựa trên các công nghệ Web hiện đại, các công nghệ chính bao gồm:

- **Framework cốt lõi**: React 19 + TypeScript
- **Công cụ build**: Vite (bản Rolldown)
- **Trực quan hóa 3D**: Three.js + @react-three/fiber + @react-three/drei
- **Trực quan hóa dữ liệu**: ECharts
- **Xử lý dữ liệu địa lý**: D3-geo
- **Thư viện hoạt họa**: GSAP
- **Thư viện style**: Styled-components
- **Công cụ debug**: Leva
- **Bố cục tự thích ứng**: autofit.js

## Cấu trúc thư mục

```
src/
├── assets/             # Tệp tài nguyên tĩnh
│   ├── sc.json         # Dữ liệu địa lý tỉnh Tứ Xuyên
│   └── sc_outline.json # Dữ liệu đường viền tỉnh Tứ Xuyên
├── components/         # Component dùng chung
│   ├── chart.tsx       # Component biểu đồ
│   └── seamVirtualScroll.tsx # Component cuộn ảo
├── hooks/              # Custom Hooks
├── pages/SCDataV/      # Trang màn hình dữ liệu
│   ├── index.tsx       # Điểm vào trang
│   ├── scMap.tsx       # Component bản đồ
│   ├── flyLine.tsx     # Component hoạt họa đường bay
│   ├── chart1.tsx      # Biểu đồ 1
│   ├── chart2.tsx      # Biểu đồ 2
│   ├── chart3.tsx      # Biểu đồ 3
│   └── content.tsx     # Component bố cục nội dung
└── App.tsx             # Component gốc của ứng dụng
```

## Hướng dẫn phát triển

### Yêu cầu môi trường

- Node.js >= 18
- PNPM >= 8

### Cài đặt dependencies

```bash
pnpm install
```

### Chạy ở chế độ phát triển

```bash
# Khởi động server phát triển
pnpm dev
```

### Build và triển khai

```bash
# Build phiên bản production
pnpm build

# Xem trước kết quả build
pnpm preview
```
