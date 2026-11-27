# The frontend is static files, served by nginx (non-root image) on port 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine
ENV API_UPSTREAM=http://gateway:3000
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY index.html /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js
COPY vendor /usr/share/nginx/html/vendor
COPY assets /usr/share/nginx/html/assets
COPY favicon.svg /usr/share/nginx/html/
EXPOSE 8080
