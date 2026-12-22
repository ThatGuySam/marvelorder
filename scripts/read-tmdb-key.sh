#!/usr/bin/env bash
# Finds the TMDB key for the update workflow and hands it to the next step.
#
# Reads TMDB_API_KEY, or else the older ACTIONS_ENV: a base64 .env file that holds other
# values too. Every value in it is masked before anything else can run,
# and only the TMDB key is passed on. Never print the decoded text.

set -euo pipefail

mask() {
    if [[ -n "$1" ]]; then
        # The runner reads % as the start of an escape
        printf '::add-mask::%s\n' "${1//'%'/%25}"
    fi
}

trim() {
    local text="$1"

    text="${text#"${text%%[![:space:]]*}"}"
    text="${text%"${text##*[![:space:]]}"}"
    printf '%s' "$text"
}

key="$(trim "${TMDB_API_KEY:-}")"
mask "$key"

decoded=''

if [[ -n "${ACTIONS_ENV:-}" ]] && ! decoded="$(base64 --decode <<< "$ACTIONS_ENV" 2> /dev/null)"; then
    decoded=''
    echo '::warning title=List update::ACTIONS_ENV is not valid base64, so it was ignored.'
fi

while IFS= read -r line; do
    line="$(trim "$line")"

    if [[ -z "$line" || "$line" == '#'* ]]; then
        continue
    fi

    # A line without a name can be the rest of a longer value
    if [[ "$line" != *=* ]]; then
        mask "$line"
        continue
    fi

    name="$(trim "${line%%=*}")"
    name="${name#export }"
    value="$(trim "${line#*=}")"
    mask "$value"

    # The same value without its quotes
    if [[ ${#value} -ge 2 && ( "$value" == \"*\" || "$value" == \'*\' ) ]]; then
        value="${value:1:${#value}-2}"
        mask "$value"
    fi

    if [[ -z "$key" && "$name" == 'TMDB_API_KEY' ]]; then
        key="$value"
    fi
done <<< "$decoded"

printf 'key=%s\n' "$key" >> "$GITHUB_OUTPUT"

if [[ -n "$key" ]]; then
    echo 'Found a TMDB key.'
else
    echo 'No TMDB key, so title details stay as they are.'
fi
