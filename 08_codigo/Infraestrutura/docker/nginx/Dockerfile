# Nginx de entrada do TrustVote: a imagem oficial + openssl, para criar um certificado
# local quando a pasta docker/nginx/certs está vazia (ex.: num PC acabado de clonar).
FROM nginx:1.28-alpine

RUN apk add --no-cache openssl

# A imagem oficial corre os scripts de /docker-entrypoint.d/ antes de arrancar o nginx.
COPY 05-certificado.sh /docker-entrypoint.d/05-certificado.sh
RUN chmod +x /docker-entrypoint.d/05-certificado.sh
