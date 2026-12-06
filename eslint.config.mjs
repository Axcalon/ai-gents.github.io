import nextVitals from 'eslint-config-next/core-web-vitals'

export default [
  ...nextVitals,
  { rules: { 'import/no-anonymous-default-export': 'off' } },
]
