#!/bin/sh
# Se não houver certificado em /etc/nginx/certs (docker/nginx/certs no PC), cria um
# autoassinado para o site abrir logo. Um certificado do mkcert que já lá esteja nunca
# é substituído. O browser avisa que o autoassinado não é confiável: basta aceitar.
set -e

PASTA=/etc/nginx/certs

if [ -s "$PASTA/cert.pem" ] && [ -s "$PASTA/key.pem" ]; then
    exit 0
fi

mkdir -p "$PASTA"
openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
    -keyout "$PASTA/key.pem" -out "$PASTA/cert.pem" \
    -subj "/CN=TrustVote local" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" 2>/dev/null

echo "$0: certificado autoassinado criado em docker/nginx/certs"
