import React from 'react'
import Navbar from '../other/ui/Navbar'
import Navlogo from "../../assets/images/others/Navlogo3.png"
import { Clock } from 'lucide-react'
import DeliveryManIcon from '../../assets/images/items/DeliveryManToon.png'
import MintLeaf from '../../assets/images/items/MintLeaf.png'
const IntroSection = () => {
  return (
    <div className='w-full h-screen bg-white px-20 pt-10 flex flex-col'>
        <Navbar/>
        <div className=' flex-1  pt-14'>
            <div className=' h-[60%] flex flex-col justify-center gap-10'>
                <h1 className='text-7xl relative'>Your One-<span className='text-[#800080] font-medium'>Stop Shop</span> <br />For Delivery
                <img src={MintLeaf} alt="mintleaf" className='absolute w-[65px] h-[40px] -top-7 left-28' />
                </h1>

                <div className='w-[240px] h-[59px]'>
                    <img className='w-full h-full' src={Navlogo} alt="logo" />
                </div>

                <div className='text-3xl'>
                    <p>Say goodbye to multiple app’s</p>
                    <p><span className='font-semibold'>Fast <span className='text-[#800080]'>Wallet</span></span> handles all your delivery Needs :)</p>
                </div>

                <div className='font-semibold flex gap-2'>
                    <button className='w-[150px] bg-[#800080] border-2 border-[#800080] text-white px-4 py-2 rounded-3xl'>
                        Order Now
                    </button>
                    <button className='w-[150px] border-2 border-[#800080] text-[#800080] px-4 py-2 rounded-3xl'>
                        Get free Call
                    </button>
                </div>
            </div>

            <div className='h-[40%]'>
                <div className='h-full w-[40%]  flex items-end justify-center'>
                    <div 
                    style={{boxShadow:"0px 0px 17px 0px #00000040"}} 
                    className='relative bg-white flex p-4 ml-8 mb-14  rounded-lg w-[300px] items-center justify-center gap-3'>
                        <p className='text-[#800080] font-semibold '>Fastest Delivery Ontime</p>
                        <Clock className='text-[#800080]'/>
                        <img className='absolute -top-[90px] -left-52 w-[290px] h-[200px]' src={DeliveryManIcon} alt="Delivery man" />
                    </div>
                </div>
            </div>
        </div>
    </div>
  )
}

export default IntroSection