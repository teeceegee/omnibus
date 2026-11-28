import { describe, expect, it } from 'vitest';
import { analyzePhraseTones, detectSyllableTone, stripDiacritics } from '../tones';

describe('Vietnamese tone & diacritic utilities', () => {
  it('strips Vietnamese diacritics including barred D/đ', () => {
    expect(stripDiacritics('Đá')).toBe('Da');
    expect(stripDiacritics('Cà phê sữa đá')).toBe('Ca phe sua da');
    expect(stripDiacritics('Hóa đơn')).toBe('Hoa don');
    expect(stripDiacritics('Bạn có nói tiếng Anh không?')).toBe('Ban co noi tieng Anh khong?');
  });

  it('detects all 6 Northern Vietnamese tones accurately', () => {
    expect(detectSyllableTone('Không')).toBe('ngang');
    expect(detectSyllableTone('chào')).toBe('huyen');
    expect(detectSyllableTone('Đá')).toBe('sac');
    expect(detectSyllableTone('Nước')).toBe('sac');
    expect(detectSyllableTone('Cảm')).toBe('hoi');
    expect(detectSyllableTone('lỗi')).toBe('nga');
    expect(detectSyllableTone('Tạm')).toBe('nang');
    expect(detectSyllableTone('biệt')).toBe('nang');
  });

  it('analyzes multi-syllable phrases into syllable tone badges', () => {
    const camOn = analyzePhraseTones('Cảm ơn');
    expect(camOn.map((s) => s.tone.key)).toEqual(['hoi', 'ngang']);

    const tinhTien = analyzePhraseTones('Tính tiền');
    expect(tinhTien.map((s) => s.tone.key)).toEqual(['sac', 'huyen']);

    const hoaDon = analyzePhraseTones('Hóa đơn');
    expect(hoaDon.map((s) => s.tone.key)).toEqual(['sac', 'ngang']);

    const caPheSuaDa = analyzePhraseTones('Cà phê sữa đá');
    expect(caPheSuaDa.map((s) => s.tone.key)).toEqual(['huyen', 'ngang', 'nga', 'sac']);
  });
});
