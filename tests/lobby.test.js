import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropOldRooms } from '../shared/lobby.js';

// localStorage giả: khoá là thuộc tính của chính nó như Storage thật, hàm nằm ở prototype.
class FakeStorage {
  getItem(k) { return this[k] ?? null; }
  removeItem(k) { delete this[k]; }
}

test('mở phòng: xoá bản lưu của phòng đã đóng, giữ phòng đang mở ở mọi game và dữ liệu khác', () => {
  const cu = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const giu = {
    'bg.hosting.V': 'VMOI1', 'bg.host.VMOI1': 'ván', 'bg.seats.VMOI1': '[]', 'bg.secrets.VMOI1': '{}',
    'bg.hosting.T': 'TKHAC', 'bg.host.TKHAC': 'ván', // tab khác đang mở phòng Tiến Lên
    'bg.name': 'Nam', 'bg.playerId': 'x', 'bg.secret': 'y', 'bg.domin.x': '{}', 'bg.xepkhoi': '{}', 'khong-phai-cua-minh': '1',
  };
  const st = Object.assign(new FakeStorage(), giu, { 'bg.host.VCU01': 'ván', 'bg.seats.VCU01': '[]', 'bg.secrets.VCU01': '{}', 'bg.host.VCU02': 'ván' });
  Object.defineProperty(globalThis, 'localStorage', { value: st, configurable: true, writable: true });
  try {
    dropOldRooms();
    assert.deepEqual({ ...st }, giu);
  } finally { if (cu) Object.defineProperty(globalThis, 'localStorage', cu); else delete globalThis.localStorage; }
});
