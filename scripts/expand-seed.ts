// Seed Set 확장 스크립트
// 기존 논문의 인용 네트워크를 탐색하여 후보 논문을 추가합니다.
// 실행: npx ts-node scripts/expand-seed.ts

import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'rebook.db');
const db = new Database(dbPath);

// Semantic Scholar API로 인용 논문 가져오기
async function fetchCitations(doi: string): Promise<any[]> {
  const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(doi)}?fields=citations.title,citations.authors,citations.year,citations.venue,citations.abstract,citations.externalIds,citations.citationCount`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.log(`  ⚠️ API 오류: ${response.status}`);
      return [];
    }
    const data = await response.json();
    return data.citations || [];
  } catch (error) {
    console.error(`  ❌ 요청 실패:`, error);
    return [];
  }
}

// 후보 논문 저장
function saveCandidates(candidates: any[], sourceDoi: string) {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO candidate_papers 
    (doi, paper_id, title, authors, year, venue, abstract, source, source_info, priority, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  let added = 0;
  for (const c of candidates) {
    if (!c.title) continue;
    
    const doi = c.externalIds?.DOI || null;
    const paperId = c.paperId || null;
    const authors = c.authors?.map((a: any) => a.name) || [];
    const priority = Math.min((c.citationCount || 0) / 100, 10); // 인용수 기반 우선순위
    
    try {
      const result = stmt.run(
        doi,
        paperId,
        c.title,
        JSON.stringify(authors),
        c.year || null,
        c.venue || null,
        c.abstract || null,
        'citation',
        `Cited by DOI:${sourceDoi}`,
        priority
      );
      if (result.changes > 0) added++;
    } catch (e) {
      // 중복 무시
    }
  }
  return added;
}

async function main() {
  console.log('🔍 Seed Set 확장 시작...\n');
  
  // 기존 논문 DOI 가져오기
  const papers = db.prepare('SELECT doi, title FROM papers WHERE doi IS NOT NULL').all() as { doi: string; title: string }[];
  
  console.log(`📚 기존 논문 ${papers.length}개의 인용 네트워크 탐색\n`);
  
  let totalAdded = 0;
  
  for (const paper of papers) {
    console.log(`📄 ${paper.title.substring(0, 50)}...`);
    console.log(`   DOI: ${paper.doi}`);
    
    const citations = await fetchCitations(paper.doi);
    console.log(`   인용 논문: ${citations.length}개 발견`);
    
    if (citations.length > 0) {
      const added = saveCandidates(citations, paper.doi);
      console.log(`   ✅ ${added}개 후보 추가됨\n`);
      totalAdded += added;
    } else {
      console.log('');
    }
    
    // Rate limit 방지 (1초 대기)
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('─'.repeat(50));
  console.log(`\n🎉 완료! 총 ${totalAdded}개 후보 논문 추가됨`);
  
  // 통계 출력
  const stats = db.prepare(`
    SELECT status, COUNT(*) as count 
    FROM candidate_papers 
    GROUP BY status
  `).all() as { status: string; count: number }[];
  
  console.log('\n📊 후보 논문 현황:');
  stats.forEach(s => console.log(`   ${s.status}: ${s.count}개`));
  
  db.close();
}

main().catch(console.error);
