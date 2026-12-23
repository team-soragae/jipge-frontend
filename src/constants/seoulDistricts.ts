/**
 * 서울 25개 구(서비스 지역, D-10). 코드는 법정동 코드 앞 5자리(시군구 코드)다.
 * 지원정책 판정 입력 sigunguCode와 같은 체계다(화면설계서 4.3).
 * 희망 지역·현재 거주지 선택에 쓴다. 서울 밖 거주지는 아직 고르지 않는다(선택 안 함).
 */
export const SEOUL_DISTRICTS = [
  { code: '11110', name: '종로구' },
  { code: '11140', name: '중구' },
  { code: '11170', name: '용산구' },
  { code: '11200', name: '성동구' },
  { code: '11215', name: '광진구' },
  { code: '11230', name: '동대문구' },
  { code: '11260', name: '중랑구' },
  { code: '11290', name: '성북구' },
  { code: '11305', name: '강북구' },
  { code: '11320', name: '도봉구' },
  { code: '11350', name: '노원구' },
  { code: '11380', name: '은평구' },
  { code: '11410', name: '서대문구' },
  { code: '11440', name: '마포구' },
  { code: '11470', name: '양천구' },
  { code: '11500', name: '강서구' },
  { code: '11530', name: '구로구' },
  { code: '11545', name: '금천구' },
  { code: '11560', name: '영등포구' },
  { code: '11590', name: '동작구' },
  { code: '11620', name: '관악구' },
  { code: '11650', name: '서초구' },
  { code: '11680', name: '강남구' },
  { code: '11710', name: '송파구' },
  { code: '11740', name: '강동구' },
] as const;

/** 시군구 코드 → "서울 ○○구". 목록에 없으면 null */
export function seoulDistrictName(code: string | null | undefined): string | null {
  const district = SEOUL_DISTRICTS.find((d) => d.code === code);
  return district ? `서울 ${district.name}` : null;
}
