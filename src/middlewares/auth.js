const adminAuth= (req,res,next)=>{
  const token="grab20";
  let adminAuthToken="grab20";
  if(adminAuthToken!=token){
    res.status(401).send("This is an unauthorized requests from your end.")
  }
  else{
    next()
  }
}

const userAuth= (req,res,next)=>{
  const token="deliver20";
  let userAuthToken="deliver20";
  if(userAuthToken!=token){
      res.status(401).send("This is an unauthorized requests from your end.")
  }
  else{
    next()
  }
}

module.exports ={
    adminAuth,
    userAuth
}