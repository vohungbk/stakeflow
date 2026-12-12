import { ImageResponse } from 'next/og';
import { APP_NAME } from '@/lib/constants';

export const alt = `${APP_NAME}: staking, portfolio and swaps on Ethereum Sepolia`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 24,
        padding: 96,
        background: '#101827',
        color: '#ffffff',
      }}
    >
      <div style={{ fontSize: 96, fontWeight: 700 }}>{APP_NAME}</div>
      <div style={{ fontSize: 40 }}>Staking, portfolio and token swaps</div>
      <div style={{ fontSize: 32, color: '#a78bfa' }}>
        Ethereum Sepolia testnet. Test tokens only.
      </div>
    </div>,
    size,
  );
}
