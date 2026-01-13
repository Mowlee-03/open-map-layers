import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from '../pages/Home'
import Map from '../pages/Map'
import Map2 from '../pages/Map2'
import Map3 from '../pages/Map3'
import Map4 from '../pages/Map4'
import Map5 from '../pages/Map5'
import Map6 from '../pages/Map6'

const Approuting = () => {
  return (
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/map' element={<Map/>}/>
      <Route path='/map2' element={<Map2/>}/>
      <Route path='/map3' element={<Map3/>}/>
      <Route path='/map4' element={<Map4/>}/>
      <Route path='/map5' element={<Map5/>}/>
      <Route path='/map6' element={<Map6/>}/>
    </Routes>
  )
}

export default Approuting