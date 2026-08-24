{{- define "helpers.list-env-variables"}}
{{- range $key, $val := .Values.appEnvironment }}
- name: {{ $key }}
  value: "{{ $val }}"
{{- end }}
{{- end }}
