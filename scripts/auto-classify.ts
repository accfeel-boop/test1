// 후보 논문 자동 분류 스크립트
// 우선순위가 높은 후보 논문을 AI로 분류합니다.
// 실행: npx ts-node scripts/auto-classify.ts [개수]

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// .env 파일 로드 (상위 폴더 확인)
function loadEnv() {
  const envPaths = [
    path.join(process.cwd(), '.env'),
    path.join(process.cwd(), '..', '.env'),
  ];
  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf-8');
      content.split('\n').forEach(line => {
        const [key, ...valueParts] = line.split('=');
        if (key && valueParts.length > 0) {
          process.env[key.trim()] = valueParts.join('=').trim();
        }
      });
      break;
    }
  }
}
loadEnv();

const dbPath = path.join(process.cwd(), 'data', 'rebook.db');
const db = new Database(dbPath);

const GROQ_API_KEY = process.env.GROK_API_KEY;
const DAILY_TOKEN_LIMIT = 300000;
const TOKENS_PER_REQUEST = 1500; // 예상 토큰 사용량

interface Candidate {
  id: number;
  title: string;
  abstract: string | null;
  authors: string;
  year: number | null;
  priority: number;
}

async function classifyPaper(title: string, abstract: string): Promise<any> {
  if (!GROQ_API_KEY) {
    console.log('  ⚠️ GROK_API_KEY 환경 변수가 설정되지 않았습니다.');
    return null;
  }

  const prompt = `다음 논문이 "디지털 읽기 vs 종이 읽기" 또는 "디지털 기기가 인지/학습에 미치는 영향" 연구와 관련이 있는지 분석해주세요.

제목: ${title}
초록: ${abstract || '(초록 없음)'}

JSON 형식으로 응답해주세요:
{
  "isRelevant": true/false,
  "confidence": 0.0-1.0,
  "category": "META_ANALYSIS" | "EXPERIMENTAL" | "LITERATURE_REVIEW" | "COGNITIVE_SCIENCE" | "NEUROSCIENCE" | "EDUCATIONAL" | "OTHER",
  "relevanceReason": "관련성 판단 이유 (1-2문장)"
}`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'moonshotai/kimi-k2-instruct-0905',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.log(`  ⚠️ API 오류: ${response.status} - ${error}`);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    // JSON 파싱
    const jsonMatch = content?.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  } catch (error) {
    console.error('  ❌ 분류 실패:', error);
    return null;
  }
}

async function main() {
  const limit = parseInt(process.argv[2]) || 10;
  
  console.log('🤖 후보 논문 자동 분류 시작...\n');
  
  // 오늘 토큰 사용량 확인
  const today = new Date().toISOString().split('T')[0];
  const usage = db.prepare('SELECT tokens_used FROM api_usage WHERE date = ?').get(today) as { tokens_used: number } | undefined;
  const tokensUsed = usage?.tokens_used || 0;
  const remaining = DAILY_TOKEN_LIMIT - tokensUsed;
  
  console.log(`📊 오늘 토큰 사용량: ${tokensUsed.toLocaleString()} / ${DAILY_TOKEN_LIMIT.toLocaleString()}`);
  console.log(`   남은 토큰: ${remaining.toLocaleString()}\n`);
  
  // 분류 가능한 최대 개수 계산
  const maxClassifiable = Math.floor(remaining / TOKENS_PER_REQUEST);
  const actualLimit = Math.min(limit, maxClassifiable);
  
  if (actualLimit <= 0) {
    console.log('⚠️ 오늘 토큰 한도에 도달했습니다. 내일 다시 시도하세요.');
    db.close();
    return;
  }
  
  console.log(`📝 분류할 논문: ${actualLimit}개 (요청: ${limit}개)\n`);
  
  // 우선순위 높은 미분류 후보 가져오기
  const candidates = db.prepare(`
    SELECT id, title, abstract, authors, year, priority 
    FROM candidate_papers 
    WHERE status = 'pending' AND llm_result IS NULL
    ORDER BY priority DESC
    LIMIT ?
  `).all(actualLimit) as Candidate[];
  
  if (candidates.length === 0) {
    console.log('✅ 분류할 후보 논문이 없습니다.');
    db.close();
    return;
  }
  
  console.log(`🔍 ${candidates.length}개 후보 논문 분류 중...\n`);
  
  let classified = 0;
  let relevant = 0;
  let totalTokens = 0;
  
  for (const candidate of candidates) {
    console.log(`📄 [${candidate.id}] ${candidate.title.substring(0, 60)}...`);
    
    const result = await classifyPaper(candidate.title, candidate.abstract || '');
    
    if (result) {
      // 결과 저장
      db.prepare(`
        UPDATE candidate_papers 
        SET llm_result = ?, llm_confidence = ?, llm_processed_at = datetime('now'), status = 'classified'
        WHERE id = ?
      `).run(JSON.stringify(result), result.confidence || 0, candidate.id);
      
      classified++;
      totalTokens += TOKENS_PER_REQUEST;
      
      if (result.isRelevant) {
        relevant++;
        console.log(`   ✅ 관련 있음 (${(result.confidence * 100).toFixed(0)}%) - ${result.category}`);
      } else {
        console.log(`   ❌ 관련 없음 (${(result.confidence * 100).toFixed(0)}%)`);
      }
    } else {
      console.log('   ⚠️ 분류 실패');
    }
    
    // Rate limit 방지 (1초 대기)
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // 토큰 사용량 업데이트
  if (totalTokens > 0) {
    const existing = db.prepare('SELECT id FROM api_usage WHERE date = ?').get(today);
    if (existing) {
      db.prepare('UPDATE api_usage SET tokens_used = tokens_used + ?, requests_count = requests_count + ? WHERE date = ?')
        .run(totalTokens, classified, today);
    } else {
      db.prepare('INSERT INTO api_usage (date, tokens_used, requests_count) VALUES (?, ?, ?)')
        .run(today, totalTokens, classified);
    }
  }
  
  console.log('\n' + '─'.repeat(50));
  console.log(`\n🎉 완료!`);
  console.log(`   분류됨: ${classified}개`);
  console.log(`   관련 논문: ${relevant}개`);
  console.log(`   토큰 사용: ~${totalTokens.toLocaleString()}`);
  
  db.close();
}

main().catch(console.error);
