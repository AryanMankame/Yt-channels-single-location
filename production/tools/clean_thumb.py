# removes the Gemini sparkle (bottom right) and resizes to 1080x1920: python3 clean_thumb.py in out.png
import cv2,sys,numpy as np
im=cv2.imread(sys.argv[1]); h,w=im.shape[:2]; k=w/756; m=np.zeros((h,w),np.uint8); cv2.circle(m,(int(636*k),int(1224*k)),int(33*k),255,-1)
o=cv2.inpaint(im,m,5,cv2.INPAINT_TELEA); a=cv2.GaussianBlur(m,(0,0),3)[...,None]/255
o=np.clip(o+np.random.default_rng(1).normal(0,1.2,o.shape)*a,0,255).astype(np.uint8); cv2.imwrite(sys.argv[2],cv2.resize(o,(1080,1920),interpolation=cv2.INTER_LANCZOS4)); print(w,h)
