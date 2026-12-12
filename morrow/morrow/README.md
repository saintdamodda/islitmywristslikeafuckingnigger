# Morrow

Chat helper for Aiden's Games, hosted on Vercel.

## Deploy

1. Push this folder to a GitHub repo.
2. In Vercel, Add New → Project, import the repo. No build settings needed.
3. Add an environment variable `NVIDIA_API_KEY` with your `nvapi-...` key.
4. Deploy (or redeploy if you added the key after the first deploy).

## Notes

- Model IDs change often. Check build.nvidia.com and update `MODELS` in `api/chat.js`.
- Morrow's persona lives in `SYSTEM_PROMPT` in `api/chat.js`.
