import { motion } from 'framer-motion'

function PageTransition({ children }) {
  return (
    <motion.section
      className="page-motion"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
    >
      {children}
    </motion.section>
  )
}

export default PageTransition
