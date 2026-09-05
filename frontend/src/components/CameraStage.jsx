import React from 'react';

/**
 * ฉากหลังของหน้าสัมภาษณ์ — ภาพจากกล้องหน้าเต็มจอ
 *
 * ก่อนเปิดกล้องจะเป็นไล่สีอุ่น ๆ แทน ไม่มีกล่องหรือปุ่มอยู่ในเลเยอร์นี้เลย
 * ปุ่มและข้อความทั้งหมดอยู่ชั้น UI ด้านบน เพื่อให้เหลือแค่กล้องกับ orb จริง ๆ
 *
 * canvas ถูกซ่อนไว้ ใช้ครอปเฟรม 512×512 ส่งขึ้น API เท่านั้น
 */
export default function CameraStage({ videoRef, canvasRef, status, aiState = 'idle' }) {
  const isLive = status === 'live';

  return (
    <div className={`cam cam--${aiState}${isLive ? ' is-live' : ''}`} aria-hidden="true">
      <video ref={videoRef} autoPlay playsInline muted className="cam__video" />
      <canvas ref={canvasRef} width={512} height={512} className="cam__canvas" />

      <span className="cam__grade" />
      <span className="cam__scrim" />
      <span className="cam__edge" />
      {status === 'requesting' && <span className="cam__waking" />}
    </div>
  );
}
