production_restore_pair() {
  case $1 in
    appearance) [ "$2" = appearance/v1/dark ] ;;
    night_shift)
      [ "$2" = "$production_night_active" ] &&
        { [ "$3" = "$production_night_active" ] || [ "$3" = "$production_night_off" ]; }
      ;;
    focus) [ "$2" != focus/v1/none ] ;;
    *) return 1 ;;
  esac
}

production_conditional() {
  if [ "$#" -ne 3 ] || ! production_valid_token "$1" "$2" || ! production_valid_token "$1" "$3"; then
    production_error 'invalid conditional setting request'
    return 1
  fi
  if ! production_capture_read "$1"; then
    [ "$1" = focus ] && return 3
    return 1
  fi
  [ "$production_value" = "$2" ] || return 3
  [ "$2" != "$3" ] || return 0
  case $1 in
    appearance)
      production_target=${3#appearance/v1/}
      production_input=$(printf 'set-appearance\t%s' "$production_target")
      ;;
    night_shift)
      if [ "$3" = "$production_night_active" ]; then production_target=on; else production_target=off; fi
      production_input=$(printf 'set-night-shift\t%s' "$production_target")
      ;;
    focus)
      if [ "$3" = focus/v1/none ]; then
        production_identifier=${2#focus/v1/}
        production_target=off
      else
        production_identifier=${3#focus/v1/}
        production_target=on
      fi
      production_name_file=$(/usr/bin/mktemp "$production_runtime/.focus-name.XXXXXX") || return 1
      /bin/chmod 600 "$production_name_file" || {
        /bin/rm -f "$production_name_file"
        return 1
      }
      if ! production_resolve_focus_name "$production_identifier" >"$production_name_file" ||
        ! production_load_focus_name "$production_name_file"; then
        /bin/rm -f "$production_name_file"
        production_error 'Focus display name is invalid'
        return 1
      fi
      /bin/rm -f "$production_name_file"
      production_input=$(printf 'set-focus\t%s\t%s' "$production_focus_name" "$production_target")
      ;;
  esac
  if [ "$1" = focus ] && [ "$3" = focus/v1/none ]; then
    production_bridge "$production_input" ok-or-missing || return 1
  else
    production_bridge "$production_input" || return 1
  fi
  production_capture_read "$1" || return 1
  [ "$production_value" = "$3" ] || {
    production_error 'native setting read-back did not match the target'
    return 1
  }
}

production_preflight() (
  production_platform || {
    production_error 'unsupported macOS platform'
    exit 1
  }
  for production_command in /usr/bin/sw_vers /usr/bin/uname /usr/bin/shortcuts \
    /usr/bin/plutil /usr/bin/stat /usr/bin/mktemp /usr/bin/shasum \
    /usr/bin/awk /usr/bin/grep /usr/bin/wc /usr/bin/tr /bin/cat /bin/rm /bin/chmod; do
    production_system_executable "$production_command" || {
      production_error 'required native command is unavailable'
      exit 1
    }
  done
  production_names=$(/usr/bin/mktemp "$production_runtime/.shortcut-list.XXXXXX") || exit 1
  production_names_err=$(/usr/bin/mktemp "$production_runtime/.shortcut-list-error.XXXXXX") || {
    /bin/rm -f "$production_names"
    exit 1
  }
  trap '/bin/rm -f "$production_names" "$production_names_err"' EXIT HUP INT TERM
  /bin/chmod 600 "$production_names" "$production_names_err" || exit 1
  production_shortcuts_list >"$production_names" 2>"$production_names_err" || {
    production_error 'native Shortcut inventory is unavailable'
    exit 1
  }
  for production_name in 'Prax Study Mode Bridge' 'Start Study Mode' 'Stop Study Mode'; do
    /usr/bin/awk -v wanted="$production_name" '$0 == wanted { count++ } END { exit !(count == 1) }' "$production_names" || {
      production_error 'required native Shortcut is missing or ambiguous'
      exit 1
    }
  done
  production_bridge_smoke || exit 1
  production_probe_safe || {
    production_error 'Night Shift getter probe is unavailable'
    exit 1
  }
  production_read_night_shift >/dev/null || exit 1
  production_read_focus >/dev/null || exit 1
  production_verify_focus_proof || exit 1
)
