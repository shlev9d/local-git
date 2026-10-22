/**
 * Smoke RLS/RPC (anon publishable key).
 * Usage: node --env-file=.env scripts/verify-visitor-rls.mjs
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  console.error('Need VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY')
  process.exit(1)
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const randomRunId = crypto.randomUUID()
let failed = 0

function check(name, ok, detail = '') {
  if (ok) {
    console.log(`ok  ${name}${detail ? ` — ${detail}` : ''}`)
  } else {
    failed += 1
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const { data: sessionData, error: sessionError } = await supabase.rpc(
  'get_visitor_session',
  { p_run_id: randomRunId },
)
check(
  'get_visitor_session(random) → null',
  !sessionError && sessionData == null,
  sessionError?.message ?? `data=${JSON.stringify(sessionData)}`,
)

const { data: runData, error: runError } = await supabase.rpc('get_visitor_run', {
  p_run_id: randomRunId,
})
check(
  'get_visitor_run(random) → null',
  !runError && runData == null,
  runError?.message ?? `data=${JSON.stringify(runData)}`,
)

const { data: excursions, error: excursionsError } = await supabase
  .from('excursions')
  .select('id,title')
  .limit(20)
check(
  'anon select excursions → []',
  !excursionsError && Array.isArray(excursions) && excursions.length === 0,
  excursionsError?.message ?? `count=${excursions?.length}`,
)

const { data: runs, error: runsError } = await supabase
  .from('excursion_runs')
  .select('id,status')
  .limit(20)
check(
  'anon select excursion_runs → []',
  !runsError && Array.isArray(runs) && runs.length === 0,
  runsError?.message ?? `count=${runs?.length}`,
)

if (failed > 0) {
  console.error(`\n${failed} check(s) failed`)
  process.exit(1)
}

console.log('\nAll anon checks passed.')
console.log(
  'Manual (SQL as logged-in guide): select id from excursions; — only own rows; get_visitor_session(random uuid) is null.',
)
