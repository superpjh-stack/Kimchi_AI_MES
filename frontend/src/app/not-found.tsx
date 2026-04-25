import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-brand mb-6">
          <span className="text-white font-black text-4xl">K</span>
        </div>
        <h1 className="text-6xl font-black text-gray-900 mb-2">404</h1>
        <p className="text-xl font-semibold text-gray-700 mb-2">페이지를 찾을 수 없습니다</p>
        <p className="text-gray-500 mb-8">요청하신 페이지가 존재하지 않거나 이동되었습니다.</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center h-11 px-6 bg-brand text-white rounded-lg font-medium hover:bg-brand-dark transition-colors"
        >
          대시보드로 돌아가기
        </Link>
      </div>
    </div>
  );
}
