import { motion } from 'framer-motion'

function Spinner({ text = 'Loading...' }) {
  return (
    <div className="center-stack">
      <motion.span
        className="spinner"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
      />
      <p className="muted-text">{text}</p>
    </div>
  )
}

export default Spinner
