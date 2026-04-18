#!/bin/bash
# 주간 자동화 스크립트
# crontab에 등록: 0 9 * * 1 /path/to/weekly-job.sh
# 매주 월요일 오전 9시 실행

cd "$(dirname "$0")/.."

echo "=========================================="
echo "ReBook 주간 자동화 작업"
echo "$(date)"
echo "=========================================="

# 1. 인용 네트워크 확장
echo ""
echo "📚 Step 1: 인용 네트워크 확장"
npx ts-node scripts/expand-seed.ts

# 2. 후보 논문 분류 (하루 토큰 한도 고려하여 50개씩)
echo ""
echo "🤖 Step 2: 후보 논문 AI 분류 (50개)"
npx ts-node scripts/auto-classify.ts 50

echo ""
echo "✅ 주간 작업 완료!"
echo "=========================================="
