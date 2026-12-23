FROM node:20

RUN apt update && apt install -y ffmpeg
WORKDIR /app

COPY myplugins /myplugins

RUN git clone https://github.com/lyfe00011/levanter.git .
RUN rm -rf .git
RUN cp /myplugins/*.js plugins/
RUN grep -n "SAFE VARS" plugins/vars.js

RUN yarn install
CMD ["sh", "-c", "cp /myplugins/*.js plugins/ && node index.js"]
