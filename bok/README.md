# 정치적 압력, 중앙은행의 대응과 금융시장

[연구 사이트](https://samiswkd.github.io/bok/) · [파일럿 결과](https://samiswkd.github.io/bok/pilot.html)

2026년 12월 공개 시점의 연구 스냅샷. 공개판의 타임라인은 수집된 기사와 관련 보도를 묶은 기록이고, 시장 파일럿은 편집 목록 10건으로 표본을 고정했다. 기사 최초 입력, SNS 게시, 브리핑 개시 시각은 다를 수 있다.

## 재현

Python 3.10 이상에서 이 폴더를 기준으로 `python3 replication/pilot.py`를 실행한다. 외부 연결 없이 월·분기 시범 지수와 data/pilot.csv 및 data/pilot.json을 재생성한다. data/curated.json에는 사건별 기준 기사가, data/windows에는 ECOS 일별 자료와 조회 가능한 Yahoo Finance 환율 5분봉 시가 및 금융투자협회 국고채 3년물 오전·오후 호가가 들어 있다. 시각을 아는 사건의 파일명과 장중 자료의 키는 Unix 초, 기사 JSON의 t는 Unix 밀리초, 표시는 KST이다. fx 변화의 단위는 원/USD, 금리 차이 단위는 bp이다. 미관측 결과는 빈 칸이다.

원천 시계열의 최신 자료로 별도 사본을 갱신하려면 `python3 replication/refresh_windows.py`를 실행한다. 시세 제공 기간과 원천 자료 정정에 따라 결과가 달라질 수 있다. 기존 동결 자료로 재현하려면 이 갱신을 생략한다.

[금융투자협회](https://www.kofiabond.or.kr/) · [한국은행 ECOS](https://ecos.bok.or.kr/) · [원·달러 장중 시세](https://finance.yahoo.com/quote/KRW%3DX/chart/) · [Binder 복제 자료](https://osf.io/kjcfh/)

후속 연구는 매체별 수록 범위 확정, 두 코더 간 일치도 검증, 동시 뉴스 통제, 독립 사건 및 해외 비교 표본 확충을 필요로 한다.
