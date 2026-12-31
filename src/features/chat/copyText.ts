/**
 * 글자를 클립보드에 복사한다. 성공하면 true.
 * 휴대폰으로 개발 서버(http://내부 IP)에 들어오면 Clipboard API가 없어서, 그때는 숨긴 입력칸으로 복사한다.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 권한이 없으면 아래 방법으로 다시 해 본다.
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  try {
    // 예전 방식이지만 보안 연결이 아닐 때 쓸 수 있는 유일한 방법이다.
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
