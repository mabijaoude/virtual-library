#!/bin/sh
# The static distribution and an unconfigured container both run without tracking.
set -eu
root=/usr/share/nginx/html
cp /etc/library-defaults.json "$root/runtime-config.json"
case "${DEPLOYED_COMMIT:-}" in
  ''|*[!a-fA-F0-9]*) commit=unknown ;;
  *) commit="$DEPLOYED_COMMIT" ;;
esac
printf '{"status":"ok","commit":"%s"}\n' "$commit" > "$root/health.json"

# nginx only trusts a forwarding header when an operator supplies trusted proxies.
mkdir -p /etc/nginx/library
config=/etc/nginx/library/region.conf
if [ -n "${CONSENT_REGION_UPSTREAM:-}" ]; then
  echo "$CONSENT_REGION_UPSTREAM" | grep -Eq '^https?://[a-zA-Z0-9.-]+(:[0-9]+)?$'
  {
    echo 'location = /privacy/region {'
    for proxy in ${CONSENT_TRUSTED_PROXIES:-}; do
      echo "$proxy" | grep -Eq '^[0-9a-fA-F:.]+(/[0-9]+)?$'
      echo "  set_real_ip_from $proxy;"
    done
    echo '  real_ip_header X-Real-IP;'
    echo "  proxy_pass $CONSENT_REGION_UPSTREAM/api/privacy/region?;"
    cat <<'END'
  proxy_pass_request_headers off;
  proxy_pass_request_body off;
  proxy_set_header Content-Length "";
  proxy_set_header X-Consent-Client-IP $remote_addr;
  proxy_connect_timeout 2s;
  proxy_read_timeout 2s;
  proxy_intercept_errors on;
  error_page 400 401 403 404 405 429 500 502 503 504 = @unknown_region;
  add_header Cache-Control no-store always;
  access_log off;
}
END
  } > "$config"
else
  echo 'location = /privacy/region { error_page 503 = @unknown_region; return 503; }' > "$config"
fi

# Only this supported policy can auto-activate. Fail closed on incompatible settings.
policy="${ANALYTICS_CONSENT_MODE:-regional-basic}:${ANALYTICS_CONSENT_VERSION:-2}:${ANALYTICS_REGION_ENDPOINT:-/privacy/region}:${ANALYTICS_REGION_POLICY_VERSION:-1}:${ANALYTICS_UNKNOWN_REGION:-require-consent}:${ANALYTICS_OUTSIDE_PROTECTED:-auto-grant}"
[ "$policy" = 'regional-basic:2:/privacy/region:1:require-consent:auto-grant' ] || exit 1
if [ "${APP_ENV:-}" = production ] && [ "${ANALYTICS_ENABLED:-false}" = true ]; then
  echo "${GA4_MEASUREMENT_ID:-}" | grep -Eq '^G-[A-Z0-9]{6,20}$'
  sed -i -e 's/"enabled": false/"enabled": true/' \
         -e 's/"provider": ""/"provider": "ga4"/' \
         -e "s/\"measurementId\": \"\"/\"measurementId\": \"$GA4_MEASUREMENT_ID\"/" "$root/runtime-config.json"
fi
