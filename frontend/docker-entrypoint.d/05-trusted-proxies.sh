#!/bin/sh
set -eu

output=/etc/nginx/trusted-proxies.conf
trusted_proxy_cidrs=${TRUSTED_PROXY_CIDRS:-}
: > "$output"

if [ -z "$trusted_proxy_cidrs" ]; then
    exit 0
fi

case "$trusted_proxy_cidrs" in
    *[!0-9A-Fa-f:./,]*)
        echo 'TRUSTED_PROXY_CIDRS must contain only comma-separated IP addresses or CIDR ranges.' >&2
        exit 1
        ;;
esac

old_ifs=$IFS
IFS=,
set -f
for cidr in $trusted_proxy_cidrs; do
    if [ -z "$cidr" ]; then
        echo 'TRUSTED_PROXY_CIDRS contains an empty entry.' >&2
        exit 1
    fi
    case "$cidr" in
        */*)
            prefix=${cidr##*/}
            prefix_value=$prefix
            while [ "${prefix_value#0}" != "$prefix_value" ]; do
                prefix_value=${prefix_value#0}
            done
            if [ -z "$prefix_value" ]; then
                echo 'TRUSTED_PROXY_CIDRS must not use a /0 prefix.' >&2
                exit 1
            fi
            ;;
    esac
    printf 'set_real_ip_from %s;\n' "$cidr" >> "$output"
done
IFS=$old_ifs
set +f
