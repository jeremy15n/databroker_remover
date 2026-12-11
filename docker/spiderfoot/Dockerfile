# SpiderFoot (https://github.com/smicallef/spiderfoot, MIT) for the optional
# "deep search" exposure check. There is no official image, and the upstream
# Dockerfile targets Alpine 3.12, so this builds a pinned commit on Debian.
FROM python:3.10-slim-bookworm

ARG SPIDERFOOT_COMMIT=0f815a203afebf05c98b605dba5cf0475a0ee5fd

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /home/spiderfoot
RUN curl -fsSL "https://github.com/smicallef/spiderfoot/archive/${SPIDERFOOT_COMMIT}.tar.gz" \
    | tar xz --strip-components=1 \
 && pip install --no-cache-dir -r requirements.txt

ENV SPIDERFOOT_DATA=/var/lib/spiderfoot \
    SPIDERFOOT_LOGS=/var/lib/spiderfoot/log \
    SPIDERFOOT_CACHE=/var/lib/spiderfoot/cache

RUN useradd --system --home /home/spiderfoot spiderfoot \
 && mkdir -p /var/lib/spiderfoot/log /var/lib/spiderfoot/cache \
 && chown -R spiderfoot:spiderfoot /var/lib/spiderfoot /home/spiderfoot

USER spiderfoot
EXPOSE 5001
CMD ["python", "sf.py", "-l", "0.0.0.0:5001"]
