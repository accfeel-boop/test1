"""
삼국지1 LLM Agent - 메인 실행 파일

LLM이 삼국지1을 플레이하는 에이전트
"""

import os
import sys
import time
import argparse
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent
sys.path.insert(0, str(PROJECT_ROOT))

from src.dosbox_emulator import DOSBoxEmulator
from src.agent import LLMAgent, RuleBasedAgent


def main():
    parser = argparse.ArgumentParser(description="삼국지1 LLM Agent")
    parser.add_argument("--game-path", type=str, 
                        default="/Users/emile/Desktop/coding/05_game_llm/sam1",
                        help="게임 폴더 경로")
    parser.add_argument("--rule-based", action="store_true", 
                        help="LLM 대신 규칙 기반 에이전트 사용")
    parser.add_argument("--steps", type=int, default=50, 
                        help="실행할 스텝 수")
    parser.add_argument("--goal", type=str, default="게임을 시작하고 군주를 선택하기",
                        help="에이전트 목표")
    parser.add_argument("--llm-interval", type=int,
                        default=int(os.getenv("LLM_INTERVAL", "3")),
                        help="LLM 호출 주기 (스텝 단위)")
    args = parser.parse_args()
    
    print(f"🎮 게임 경로: {args.game_path}")
    
    # 에뮬레이터 초기화
    print("🔧 DOSBox 초기화 중...")
    emu = DOSBoxEmulator(game_path=args.game_path)
    
    # 에이전트 초기화
    if args.rule_based:
        print("🤖 규칙 기반 에이전트 사용")
        agent = RuleBasedAgent()
    else:
        print("🧠 LLM 에이전트 초기화 중...")
        try:
            # 게임 데이터 파서를 포함하여 초기화
            agent = LLMAgent(game_path=args.game_path)
            print(f"   Provider: {agent.provider}, Model: {agent.model}")
            if agent.game_parser:
                print("   📊 게임 데이터 파서 활성화됨")
        except Exception as e:
            print(f"⚠️ LLM 초기화 실패: {e}")
            print("   규칙 기반 에이전트로 대체합니다.")
            agent = RuleBasedAgent()
    
    print(f"🎯 목표: {args.goal}")
    print(f"📊 실행 스텝: {args.steps}")
    print("-" * 50)
    
    try:
        # DOSBox 시작
        emu.start(executable="SANGOKU.COM")
        
        # 게임 로딩 대기
        print("⏳ 게임 로딩 대기 중...")
        time.sleep(5)
        
        # 메인 루프
        last_decision = {"thought": "", "action": "enter", "params": {}}
        
        for step in range(args.steps):
            print(f"\n{'='*50}")
            print(f"📍 Step {step + 1}/{args.steps}")
            
            # 스크린샷 시도 (권한 문제로 실패할 수 있음)
            screenshot_path = emu.save_screenshot(f"step_{step:03d}")
            
            # 게임 상태 구성 (파서가 있으면 실제 데이터 포함)
            game_state = {
                "step": step,
                "phase": "title" if step < 5 else "select_lord" if step < 15 else "game"
            }
            
            # 스크린샷은 선택적으로 포함 (주요 정보는 파서에서)
            if screenshot_path:
                game_state["screenshot"] = screenshot_path
            
            # 에이전트 의사결정
            should_call_llm = (step % max(args.llm_interval, 1) == 0)
            
            if args.rule_based or should_call_llm:
                decision = agent.decide_action(game_state, goal=args.goal)
                last_decision = decision
            else:
                decision = last_decision
            
            print(f"💭 생각: {decision.get('thought', '')[:80]}")
            print(f"🎮 액션: {decision['action']}")
            
            # 액션 실행
            action = decision['action'].lower()
            emu.press_key(action)
            
            # 대기
            time.sleep(0.5)
            
            # DOSBox 종료 체크
            if not emu.is_running():
                print("게임이 종료되었습니다.")
                break
    
    except KeyboardInterrupt:
        print("\n\n⏹️ 사용자에 의해 중단됨")
    
    finally:
        # 토큰 사용량 출력
        if hasattr(agent, 'token_usage'):
            print("\n" + "=" * 50)
            agent.print_token_usage()
            print("=" * 50)
        
        print("\n🛑 DOSBox 종료")
        emu.stop()


if __name__ == "__main__":
    main()
