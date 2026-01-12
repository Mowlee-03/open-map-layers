import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from '../pages/Home'
import Map from '../pages/Map'
import Map2 from '../pages/Map2'
import Map4 from '../pages/Map4'

const Approuting = () => {
  return (
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/map' element={<Map/>}/>
      <Route path='/map2' element={<Map2/>}/>
      <Route path='/map4' element={<Map4/>}/>
    </Routes>
  )
}

export default Approuting