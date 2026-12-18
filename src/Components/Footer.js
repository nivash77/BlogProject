import Link from "next/link";
export const Footer=()=>{
    return (
      <>
        <footer className="w-full bg-white/30 px-4 py-4 text-center text-sm backdrop-blur-sm sm:text-base">
          <Link href='https://www.linkedin.com/in/nivash-m-2k4?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app' target="_blank"><p className="break-words text-gray-700">Made with &#10084; by BlackHeart_Nivash</p></Link>
        </footer>
      </>
    );
}