import { Link } from 'react-router-dom'
import { BRAND } from '../constants/brand'

export default function NotFound() {
  return (
    <div className="px-6 pt-10 text-center md:pt-20">
      <h2 className="text-2xl font-semibold">Sorry, this page isn't available.</h2>
      <p className="mt-6 text-base">
        The link you followed may be broken, or the page may have been removed.{' '}
        <Link to="/" className="text-link">Go back to {BRAND.name}.</Link>
      </p>
    </div>
  )
}
