// PM2 cho TA Studio. Tên app có tiền tố "ta-studio-" để không lẫn với LMS.
// Chạy trên VPS (sau khi build):
//   pm2 start deploy/pm2/ecosystem.config.cjs && pm2 save
// Biến môi trường đọc từ /srv/ta-studio/shared/.env (không commit).
module.exports = {
  apps: [
    {
      name: "ta-studio-api",
      cwd: "/srv/ta-studio/current/apps/api",
      script: "dist/index.js",
      node_args: "--env-file=/srv/ta-studio/shared/.env",
      instances: 1, // job định kỳ chạy trong process này: KHÔNG tăng lên cluster
      exec_mode: "fork",
      max_memory_restart: "300M",
      env: { NODE_ENV: "production", PORT: "3001" },
      out_file: "/var/log/ta-studio/api.out.log",
      error_file: "/var/log/ta-studio/api.err.log",
      time: true,
    },
  ],
};
