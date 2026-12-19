import logoImg from '../assets/logo-icpw.png'

export default function Logo({ compact = false }) {
  return (
    <span className="logo-wrap">
      <img className="logo-mark" src={logoImg} alt="Logo ICPW — Indonesian Civilian Police Watch" />
      {!compact && (
        <span className="logo-text">
          <strong>ICPW</strong>
          <small>Indonesian Civilian Police Watch</small>
        </span>
      )}
    </span>
  )
}
