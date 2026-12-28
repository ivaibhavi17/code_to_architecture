import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeCodebase, generateDiagramSvg, generateMermaid, THEME_PALETTES } from '../src/utils/codeAnalyzer.js'
import { runMlSuite, semanticSearchFiles } from '../src/utils/mlEngine.js'
import { evaluateFitnessRules, generateTechSpecMarkdown } from '../src/utils/fitnessRules.js'
import { SAMPLE_PROJECTS } from '../src/utils/sampleProjects.js'

test('strips single-line and multi-line comments before extracting imports', () => {
  const result = analyzeCodebase([
    { name: 'src/a.js', content: "// import fake from './b';\n/* import alsoFake from './b'; */\nexport const x = 1;" },
    { name: 'src/b.js', content: 'export const y = 2;' },
    { name: 'src/c.js', content: "import { y } from './b';\nexport const z = y;" },
  ])
  assert.equal(result.edges.some(e => e.from === 'src/a.js'), false, 'commented import must not create edge')
  assert.equal(result.edges.some(e => e.from === 'src/c.js' && e.to === 'src/b.js'), true, 'real import must create edge')
})

test('detects circular dependencies accurately', () => {
  const cyclic = analyzeCodebase([
    { name: 'src/a.js', content: "import { b } from './b'; export const a = () => b();" },
    { name: 'src/b.js', content: "import { a } from './a'; export const b = () => a();" },
  ])
  assert.equal(cyclic.cycles.length, 1)
  const fitness = evaluateFitnessRules(cyclic)
  const cycleRule = fitness.rules.find(r => r.id === 'no-cycles')
  assert.equal(cycleRule.status, 'fail')
})

test('detects layer isolation violation when UI imports DB directly', () => {
  const bad = analyzeCodebase([
    { name: 'src/components/Dashboard.jsx', content: "import { db } from '../models/db'; export default function Dashboard() { return db; }" },
    { name: 'src/models/db.js', content: 'export const db = {};' },
  ])
  const fitness = evaluateFitnessRules(bad)
  const layerRule = fitness.rules.find(r => r.id === 'layer-isolation')
  assert.equal(layerRule.status, 'fail')
  assert.equal(layerRule.violations.length, 1)
})

test('parses multi-language imports across Java, Go, Rust, PHP, and Ruby', () => {
  const multi = analyzeCodebase([
    { name: 'src/main/java/com/app/Controller.java', content: 'import com.app.UserService;\npublic class Controller {}' },
    { name: 'src/main/java/com/app/UserService.java', content: 'public class UserService {}' },
    { name: 'main.go', content: 'package main\nimport "app/handler"\nfunc main() {}' },
    { name: 'handler/handler.go', content: 'package handler' },
    { name: 'src/main.rs', content: 'use crate::utils;\nfn main() {}' },
    { name: 'src/utils.rs', content: 'pub fn helper() {}' },
    { name: 'index.php', content: "<?php require_once 'db.php'; ?>" },
    { name: 'db.php', content: '<?php $db = null; ?>' },
    { name: 'app.rb', content: "require_relative 'helper'" },
    { name: 'helper.rb', content: 'def run; end' },
  ])
  assert.equal(multi.edges.length, 5)
})

test('connects frontend fetch(/api/...) calls to backend route files', () => {
  const fullstack = analyzeCodebase([
    { name: 'client/api.js', content: "export const load = () => fetch('/api/users');" },
    { name: 'server/routes/users.js', content: "import { Router } from 'express'; const router = Router(); router.get('/users', () => {});" },
  ])
  assert.ok(fullstack.edges.some(e => e.kind === 'http' && e.from === 'client/api.js' && e.to === 'server/routes/users.js'))
})

test('runs full AI/ML suite, fitness scorecard, SVG themes, Mermaid & tech spec across all samples', () => {
  for (const s of SAMPLE_PROJECTS) {
    const analysis = analyzeCodebase(s.code)
    assert.ok(analysis.nodes.length >= 1, `${s.label} should have nodes`)

    const ml = runMlSuite(analysis)
    assert.ok(ml.healthScore >= 10 && ml.healthScore <= 100)
    assert.ok(ml.pagerank.length === analysis.nodes.length)
    assert.ok(ml.riskScores.length === analysis.nodes.length)
    assert.ok(Array.isArray(semanticSearchFiles('user auth order', ml.tfidf, analysis.nodes)))

    const fitness = evaluateFitnessRules(analysis)
    assert.ok(fitness.rules.length === 6)
    const md = generateTechSpecMarkdown(analysis, fitness)
    assert.ok(md.includes('Fitness Score'))

    for (const theme of Object.keys(THEME_PALETTES)) {
      const svg = generateDiagramSvg(analysis, 'arch', theme)
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'))
      assert.equal(svg.includes('var(--'), false)
    }

    assert.ok(generateMermaid(analysis, 'diagram').includes('flowchart LR'))
    assert.ok(generateMermaid(analysis, 'class').includes('classDiagram'))
  }
})
