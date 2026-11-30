FROM nginx:1.27-alpine

# Serve the WebPilot demo pages on port 5500 (matching the local Quick Start port)
COPY demo /usr/share/nginx/html/demo

RUN printf '%s\n' \
  'server {' \
  '  listen 5500;' \
  '  server_name _;' \
  '  root /usr/share/nginx/html;' \
  '  index index.html;' \
  '  location = / {' \
  '    return 302 /demo/;' \
  '  }' \
  '  location / {' \
  '    try_files $uri $uri/ =404;' \
  '  }' \
  '}' > /etc/nginx/conf.d/default.conf

EXPOSE 5500
