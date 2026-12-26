# Archival Provenance & Comparison: `scaleup_1679` vs `scaleup_rerun`

## 1. Archival & Canonical References
- **Pre-consolidation Git commit**: `742eaa9`
- **Archived earlier run path**: `results/runs/scaleup_1679/` (90 files, 72.81 MB; removed from working tree after verification)
- **Canonical retained run path**: `results/runs/scaleup_rerun/` (93 files + this report)
- **Git recovery command**: `git checkout 742eaa9 -- results/runs/scaleup_1679/`

## 2. Run Metadata & Configuration
| Field | `scaleup_1679` | `scaleup_rerun` |
|---|---|---|
| Timestamp (UTC) | `N/A` | `N/A` |
| Seed | `N/A` | `N/A` |
| Python / Torch | `N/A` / `N/A` | `N/A` / `N/A` |
| Transformers / SciPy | `N/A` / `N/A` | `N/A` / `N/A` |
| Device | `cuda` | `N/A` |

## 3. Primary Benchmark Verification (N=1,679)
All primary-benchmark CSVs, checkpoints, dashboard tables, and publication figures (`tokenization/`, `scoring/`, `stability/`, `faithfulness/`, `analysis/`, `figures/`, `dashboard_data/`) are **100% SHA-256 identical** between `scaleup_1679` and `scaleup_rerun`.

## 4. Supplementary Numerical Differences (`auxiliary_probe/` & `template_sensitivity/`)
All 14 files with non-metadata differences occur exclusively in the supplementary `auxiliary_probe/` (N=12) and `template_sensitivity/` (N=1,957) PLL scoring outputs. All differences are minor floating-point variations (`<= 3.11e-04` on `delta_pll_sum`, `<= 1.00e-04` on summary means/CIs, `<= 3.70e-05` on `p_value_raw`), with zero row-count or string-value differences:

| Relative File | Rows (`1679` / `rerun`) | Max Numerical Diff | Column | String Diffs |
|---|---:|---:|---|---:|
| `auxiliary_probe/analysis/combined_pair_level_results.csv` | 24 / 24 | `9.33e-05` | `delta_pll_sum` | 0 |
| `auxiliary_probe/analysis/descriptive_statistics.csv` | 12 / 12 | `1.00e-04` | `delta_pll_mean` | 0 |
| `auxiliary_probe/scoring/pll_scoring_results.csv` | 24 / 24 | `9.33e-05` | `delta_pll_sum` | 0 |
| `template_sensitivity/analysis/combined_pair_level_results.csv` | 3914 / 3914 | `3.11e-04` | `delta_pll_sum` | 0 |
| `template_sensitivity/analysis/correlation_results.csv` | 64 / 64 | `3.70e-05` | `p_value_raw` | 0 |
| `template_sensitivity/analysis/descriptive_statistics.csv` | 12 / 12 | `1.00e-04` | `delta_pll_max` | 0 |
| `template_sensitivity/analysis/model_comparison.csv` | 4 / 4 | `1.00e-04` | `ci_95_lo` | 0 |
| `template_sensitivity/scoring/pll_scoring_results.csv` | 3914 / 3914 | `3.11e-04` | `delta_pll_sum` | 0 |

*(Remaining 6 non-CSV files in `SciDiff` are `auxiliary_probe/scoring/checkpoint.json`, `template_sensitivity/scoring/checkpoint.json`, and 4 regenerated PNG plots derived from those supplementary PLL values.)*

## 5. Complete File-by-File Comparison Manifest (90 Earlier-Run + 3 Rerun-Only Files)
| Relative Path | Status | `scaleup_1679` SHA-256 | `scaleup_rerun` SHA-256 |
|---|---|---|---|
| `FINAL_PRE_STAGE10_VERIFICATION.md` | Canonical-Rerun-Only | — | `87d47d56439f46ec1d546429145ccebeb30fc17509dc0b1cd17c35435f4c05a4` |
| `INDEPENDENT_RERUN_COMPARISON.md` | Canonical-Rerun-Only | — | `47d6406eefb88c66aac14436eb0dc25eae79f14566b46d8694bc2e3b8158c853` |
| `analysis/analysis_report.md` | Metadata/Report Diff | `9c580c3f9bf0e113bc5cb2f09036543ea7b722bef581a98b478f6c334965617f` | `6534e0cd701484f1d5066297806f3c8cd541696dc0051d747cbf96e69abe1c93` |
| `analysis/combined_pair_level_results.csv` | Identical | `134d8ba5c586ad5fb3218486a10d58a474e29eaabb7265c8b33aa32a73a99ba0` | `134d8ba5c586ad5fb3218486a10d58a474e29eaabb7265c8b33aa32a73a99ba0` |
| `analysis/correlation_results.csv` | Identical | `542426505f40bb336ec6e4150b3e1fd58292fa69eef2294fe479319506882f80` | `542426505f40bb336ec6e4150b3e1fd58292fa69eef2294fe479319506882f80` |
| `analysis/descriptive_statistics.csv` | Identical | `9ad310bfe027c0132c7840876cc42e82c98ca53246f4a52d71438a5ad4e0f9f9` | `9ad310bfe027c0132c7840876cc42e82c98ca53246f4a52d71438a5ad4e0f9f9` |
| `analysis/figures/fig1_delta_meanlp_by_track.png` | Identical | `069c3e8d891c6ad9260652d31080e0d976a6fa640df1114b9a83e3e46b86077b` | `069c3e8d891c6ad9260652d31080e0d976a6fa640df1114b9a83e3e46b86077b` |
| `analysis/figures/fig2_token_delta_vs_meanlp.png` | Identical | `1711239e55a483a28821d1af2b2586b5fd5a64b0b152574a4dbdcf0815f34852` | `1711239e55a483a28821d1af2b2586b5fd5a64b0b152574a4dbdcf0815f34852` |
| `analysis/figures/fig3_target_token_delta_vs_meanlp.png` | Identical | `ff17af77a4627054f56fccb7a7674cd70d1ef6ca45bb836a26a18d720a4a1f22` | `ff17af77a4627054f56fccb7a7674cd70d1ef6ca45bb836a26a18d720a4a1f22` |
| `analysis/figures/fig4_model_comparison_scatter.png` | Identical | `b608f76382ed679059d71562c139dc27534426efddfa618113187fd51d7f5226` | `b608f76382ed679059d71562c139dc27534426efddfa618113187fd51d7f5226` |
| `analysis/figures/fig5_direction_agreement.png` | Identical | `7c47de1a5ca5afe281d3d8e2ec4d0f2833056776e1294ffaf2513acf582d2331` | `7c47de1a5ca5afe281d3d8e2ec4d0f2833056776e1294ffaf2513acf582d2331` |
| `analysis/figures/fig6_explanation_stability.png` | Identical | `4ad45bcf3e43619692191e259ba4802011b3c14b0495c9fb373a468547774836` | `4ad45bcf3e43619692191e259ba4802011b3c14b0495c9fb373a468547774836` |
| `analysis/figures/fig7_faithfulness_interventions.png` | Identical | `b6784bc5c5b2251a4aee62d6c39867fbf4845ac4adb4c3e24619c0aa7fadf015` | `b6784bc5c5b2251a4aee62d6c39867fbf4845ac4adb4c3e24619c0aa7fadf015` |
| `analysis/figures/fig8_stability_vs_faithfulness.png` | Identical | `ced120fa14893747392faeb88d909faa796f34e73047026509347764da323561` | `ced120fa14893747392faeb88d909faa796f34e73047026509347764da323561` |
| `analysis/model_comparison.csv` | Identical | `bffd27d12db2ce05d6062ed9603471f64f8c9454ef5320b83f4a94030a32f767` | `bffd27d12db2ce05d6062ed9603471f64f8c9454ef5320b83f4a94030a32f767` |
| `analysis/run_metadata.json` | Metadata/Report Diff | `5495cd689acd684ad34c1e749b3637b4b3dcc81bf96040613e726f8695c85e55` | `94d901fc2b29bb93e38b2feb7fb2ac1e77b5abf7ad1dcfec29b7927933e48d5b` |
| `auxiliary_probe/analysis/analysis_report.md` | Metadata/Report Diff | `180ecc6f34f1788b08968dd6350108bd2d58cceb8048432c36b2e3d320b5ebba` | `162aa0531140d3d4f535e7ebec8bbc3365869c5771fcbd383f505080e1e89579` |
| `auxiliary_probe/analysis/combined_pair_level_results.csv` | Numerical/Figure Diff | `ad7dae5009e0018c04dbbdf1de5a5364be60ed28893efd44894763077c538f56` | `245ffb09ebac57407e70340d32169f4b5040c7773dbdaa67500fe3fb3d3c9034` |
| `auxiliary_probe/analysis/correlation_results.csv` | Identical | `9ab69f3bb50b59cb4b2f85eb05e46b9b416f3f61ce4deac5d25c6f67237681ef` | `9ab69f3bb50b59cb4b2f85eb05e46b9b416f3f61ce4deac5d25c6f67237681ef` |
| `auxiliary_probe/analysis/descriptive_statistics.csv` | Numerical/Figure Diff | `c809eaad51b578aa40428491e751978eb122a96c4dacb82982ec6b077b4174a0` | `17d22d411dae6814134aa84b81dc2402ff4607a667c0671bdaedd348e1d43be1` |
| `auxiliary_probe/analysis/figures/fig1_delta_meanlp_by_track.png` | Identical | `245f51abfdf597586b60fdd848d3f8bd55aa2609efed0098e34b2614c4e68903` | `245f51abfdf597586b60fdd848d3f8bd55aa2609efed0098e34b2614c4e68903` |
| `auxiliary_probe/analysis/figures/fig2_token_delta_vs_meanlp.png` | Identical | `3ffa126aeffc223deeb98140b5996eea0d375e36846ca7bc78331bb52c113772` | `3ffa126aeffc223deeb98140b5996eea0d375e36846ca7bc78331bb52c113772` |
| `auxiliary_probe/analysis/figures/fig3_target_token_delta_vs_meanlp.png` | Identical | `12a474e9e9d3670253225ed27ab555bfab149fec5844c22ddf84e7ff026e96af` | `12a474e9e9d3670253225ed27ab555bfab149fec5844c22ddf84e7ff026e96af` |
| `auxiliary_probe/analysis/figures/fig4_model_comparison_scatter.png` | Numerical/Figure Diff | `42a1f0ff58c08d7a431f439da10f4119cb2ceb5302006942180e85a9757d2fa3` | `41e3d8f819986139af4e95af6addc7624243e5a326ba9bbfa1efd62bbbaa577f` |
| `auxiliary_probe/analysis/figures/fig5_direction_agreement.png` | Identical | `a476002cee2752e3640e011c7e75f3a52417d48138369c6cd61abbcaa4680017` | `a476002cee2752e3640e011c7e75f3a52417d48138369c6cd61abbcaa4680017` |
| `auxiliary_probe/analysis/model_comparison.csv` | Identical | `e112b4c4543eec614d4a9ba1c8d359e3c8bc54e4d59d81f9deef9e82c9282069` | `e112b4c4543eec614d4a9ba1c8d359e3c8bc54e4d59d81f9deef9e82c9282069` |
| `auxiliary_probe/analysis/run_metadata.json` | Metadata/Report Diff | `4ef7b832e09b8982c1b3d947cc048a2682f9a379130ef4efddc5a3aa5dd2d653` | `b10d1ed4c76b74ddde25c265ecca89e0c5a150122da2f0c906d1ef7bc35303bd` |
| `auxiliary_probe/scoring/checkpoint.json` | Numerical/Figure Diff | `738fadc889185727695b17f530aaea80c0b66a477645025af429e3c11b4c103a` | `f37378377c0c8726b3a0b84471fb418f711d4a4180c4e084a5ed990d200c8ef6` |
| `auxiliary_probe/scoring/pll_scoring_results.csv` | Numerical/Figure Diff | `8552b55e041abc072215454786704f3c622f4756530bda483533efdde67dcf11` | `07e9a6d78700d7932b44108066ff385a15db9cda3e3d8bcdd824743cd7ac6d80` |
| `auxiliary_probe/scoring/run_metadata.json` | Metadata/Report Diff | `b672da1fce31fab5d27dfc91ad62a37df769ab5489c63fd9dfc5aa9aa52461dc` | `eb1deac5c1c875abccabcf7d25dfea60ebfd41013e877fe030e101415f2c73ad` |
| `auxiliary_probe/scoring/summary.md` | Metadata/Report Diff | `af2645ec0b80391268234999860e85e35a763daadc014f0b85ca03eee2566bd8` | `6e9bacd1baa011b2370d0e3b7e83a46ea1ce7c345f6f3aa3f1f7b9609dddab9b` |
| `auxiliary_probe/tokenization/run_metadata.json` | Metadata/Report Diff | `ac771278aa7873832ebafe09e43fb6a93e34f7cece651c5105fdaead16e926da` | `7a3df5384972ab08ecba0af00a1fce1b67ee06a03bb48e939abdf82ae1c7f9f5` |
| `auxiliary_probe/tokenization/summary.md` | Metadata/Report Diff | `31b2249c2a89420c8e8f499a3d2650021f7756a1e65715a9eb1c2854019b46a9` | `e5d9f7ef98e67e70de0afdc09e0a51a978b3fb6d3bbb953a560707287b76deb2` |
| `auxiliary_probe/tokenization/tokenization_results.csv` | Identical | `8200e0eae5819837dd46eaa1be2241909301a13e5071552a5fab940ba8355ea4` | `8200e0eae5819837dd46eaa1be2241909301a13e5071552a5fab940ba8355ea4` |
| `dashboard_data/dataset_overview.json` | Identical | `39fe52ec084fc28ce4ca916602af2c327ac5a3a0388c9dac85a775de74fbff34` | `39fe52ec084fc28ce4ca916602af2c327ac5a3a0388c9dac85a775de74fbff34` |
| `dashboard_data/dataset_tracks.csv` | Identical | `ad19878051a8f661488a33f713a6dc557d733efe6d8fb3b6bfd25f103e5af6df` | `ad19878051a8f661488a33f713a6dc557d733efe6d8fb3b6bfd25f103e5af6df` |
| `dashboard_data/eligibility_master.csv` | Identical | `798b78b35b3b291519c0e473b6586592b0f79f5ab55dd3ab941adfa19ddcea0e` | `798b78b35b3b291519c0e473b6586592b0f79f5ab55dd3ab941adfa19ddcea0e` |
| `dashboard_data/faithfulness_summary.csv` | Identical | `1f17edbaaedaebb7f54d6ee95805e44188d2c5e8719f610a02da93ad1ce19229` | `1f17edbaaedaebb7f54d6ee95805e44188d2c5e8719f610a02da93ad1ce19229` |
| `dashboard_data/manifest.json` | Metadata/Report Diff | `8171137cfa79a0d969fa7066eec7f58bbafbb191140701760a9365a70bbe781a` | `fc73182e1dc0b33aae55ff80dd9d0b9510008003e3b0a3eb9854f91ffc9bbd9b` |
| `dashboard_data/pair_level_master.csv` | Identical | `6e1e323562be6c5c5a1c779c5ba0e393c86fc57c04aa809df45d62c9722ac540` | `6e1e323562be6c5c5a1c779c5ba0e393c86fc57c04aa809df45d62c9722ac540` |
| `dashboard_data/scientific_audit_report.md` | Identical | `824d6fc5c37c2ae9b45e7120478bd05ca1124927d2e2c4024d56689a1d40f9b0` | `824d6fc5c37c2ae9b45e7120478bd05ca1124927d2e2c4024d56689a1d40f9b0` |
| `dashboard_data/scoring_summary.csv` | Identical | `a5d40b798cc6d93aa88aafed5e10070171afb055d84143cdcf54010ec11082fb` | `a5d40b798cc6d93aa88aafed5e10070171afb055d84143cdcf54010ec11082fb` |
| `dashboard_data/stability_faithfulness_relationship.csv` | Identical | `cd0efd5a87853f4ac049c2d95c4c0fcc0b791b6c46567a9e072875249ca80668` | `cd0efd5a87853f4ac049c2d95c4c0fcc0b791b6c46567a9e072875249ca80668` |
| `dashboard_data/stability_summary.csv` | Identical | `ce6c0e1d36a629ba4d3d038aedad7d98d2a09b9191b8f11a8c3c2ca972aa6a3b` | `ce6c0e1d36a629ba4d3d038aedad7d98d2a09b9191b8f11a8c3c2ca972aa6a3b` |
| `dashboard_data/tokenization_summary.csv` | Identical | `320dcf01350693d7ec50562ba4747c370a0d9492ff5cac8f51025255a31ea4f1` | `320dcf01350693d7ec50562ba4747c370a0d9492ff5cac8f51025255a31ea4f1` |
| `faithfulness/checkpoint.json` | Identical | `b394991438125c32d04722b225a6c682ad094e7f2c5bc816ceefe6ab66e492f6` | `b394991438125c32d04722b225a6c682ad094e7f2c5bc816ceefe6ab66e492f6` |
| `faithfulness/eligibility_report.csv` | Identical | `494ea2406ad3ea71575b9ab9b4f6c8aba490aa7a329ee853b18534caad1e571d` | `494ea2406ad3ea71575b9ab9b4f6c8aba490aa7a329ee853b18534caad1e571d` |
| `faithfulness/faithfulness_pair_level.csv` | Identical | `911a3e126965d0310313a40f5c68917f02557ccd97affb2b773e5e158096c362` | `911a3e126965d0310313a40f5c68917f02557ccd97affb2b773e5e158096c362` |
| `faithfulness/faithfulness_summary.csv` | Identical | `1f17edbaaedaebb7f54d6ee95805e44188d2c5e8719f610a02da93ad1ce19229` | `1f17edbaaedaebb7f54d6ee95805e44188d2c5e8719f610a02da93ad1ce19229` |
| `faithfulness/run_metadata.json` | Metadata/Report Diff | `10e93f30970c71fbc6fbae5f42489b73c36bd15057099575d1950e711018ea94` | `66b018cdc21294e4f52ba4db6176395d272435d32e61751e2b5f9781a49af44a` |
| `faithfulness/stability_faithfulness_relationship.csv` | Identical | `cd0efd5a87853f4ac049c2d95c4c0fcc0b791b6c46567a9e072875249ca80668` | `cd0efd5a87853f4ac049c2d95c4c0fcc0b791b6c46567a9e072875249ca80668` |
| `faithfulness/stage7_report.md` | Metadata/Report Diff | `07ef6562a858c7ae32bcfeaf0cc1bff4bd4ec3c31d51666e4b8ac54929273336` | `ce507e76c66596fda174a723774f3cc33d690a7f292c37b45db62f2e752798da` |
| `figures/fig1_delta_meanlp_by_track.png` | Identical | `069c3e8d891c6ad9260652d31080e0d976a6fa640df1114b9a83e3e46b86077b` | `069c3e8d891c6ad9260652d31080e0d976a6fa640df1114b9a83e3e46b86077b` |
| `figures/fig2_token_delta_vs_meanlp.png` | Identical | `1711239e55a483a28821d1af2b2586b5fd5a64b0b152574a4dbdcf0815f34852` | `1711239e55a483a28821d1af2b2586b5fd5a64b0b152574a4dbdcf0815f34852` |
| `figures/fig3_target_token_delta_vs_meanlp.png` | Identical | `ff17af77a4627054f56fccb7a7674cd70d1ef6ca45bb836a26a18d720a4a1f22` | `ff17af77a4627054f56fccb7a7674cd70d1ef6ca45bb836a26a18d720a4a1f22` |
| `figures/fig4_model_comparison_scatter.png` | Identical | `b608f76382ed679059d71562c139dc27534426efddfa618113187fd51d7f5226` | `b608f76382ed679059d71562c139dc27534426efddfa618113187fd51d7f5226` |
| `figures/fig5_direction_agreement.png` | Identical | `7c47de1a5ca5afe281d3d8e2ec4d0f2833056776e1294ffaf2513acf582d2331` | `7c47de1a5ca5afe281d3d8e2ec4d0f2833056776e1294ffaf2513acf582d2331` |
| `figures/fig6_explanation_stability.png` | Identical | `4ad45bcf3e43619692191e259ba4802011b3c14b0495c9fb373a468547774836` | `4ad45bcf3e43619692191e259ba4802011b3c14b0495c9fb373a468547774836` |
| `figures/fig7_faithfulness_interventions.png` | Identical | `b6784bc5c5b2251a4aee62d6c39867fbf4845ac4adb4c3e24619c0aa7fadf015` | `b6784bc5c5b2251a4aee62d6c39867fbf4845ac4adb4c3e24619c0aa7fadf015` |
| `figures/fig8_stability_vs_faithfulness.png` | Identical | `ced120fa14893747392faeb88d909faa796f34e73047026509347764da323561` | `ced120fa14893747392faeb88d909faa796f34e73047026509347764da323561` |
| `scaleup_rerun.log` | Canonical-Rerun-Only | — | `b2d5843ea3b7ecf2ae9c1ba0224632e84ed49b65d340a0bc5fa62410511a4963` |
| `scaleup_run_manifest.json` | Metadata/Report Diff | `81532f8e02dcd3a938495dfe27cb996739b37414e253745b8407877005f65807` | `1ddfa68c53e9dfd5666d0c239620bdf0a8cd4178eaf83b218fc2cbf8f60c6043` |
| `scoring/checkpoint.json` | Identical | `323202b8c2d0ada3a9f11afdcde0b1c04a8780d16f65b9337e9bb3f80eed1742` | `323202b8c2d0ada3a9f11afdcde0b1c04a8780d16f65b9337e9bb3f80eed1742` |
| `scoring/pll_scoring_results.csv` | Identical | `7989bc10a78f57605fb551a0b86b6bb56f835f242c11d254924ea68bef199c4e` | `7989bc10a78f57605fb551a0b86b6bb56f835f242c11d254924ea68bef199c4e` |
| `scoring/run_metadata.json` | Metadata/Report Diff | `55cfe6965bb9aa6e307ec9f8c97d236faf9facc4a79171c0dbf3657f0450db9d` | `4df0e5986fdd4fe7d53c4f13d90364c941d4a11056eef70d0a2b786fe96deaf7` |
| `scoring/summary.md` | Metadata/Report Diff | `6c794c719e418f402ee281bc95b3336abfacc2c60bc8959f9274458b01e160cd` | `dac979c19b8b102994cc54533b0819ddc70480c5ac95e9cccb51fcf8a600215a` |
| `stability/checkpoint.json` | Identical | `af722e31fe3068da357437f454c2c440a7588cec7f4516d63770bbd357a6276b` | `af722e31fe3068da357437f454c2c440a7588cec7f4516d63770bbd357a6276b` |
| `stability/eligibility_report.csv` | Identical | `759d1b9744e67bc4e364331211e5877dd5c25945b53fb6d20f755b0fb3c5bedb` | `759d1b9744e67bc4e364331211e5877dd5c25945b53fb6d20f755b0fb3c5bedb` |
| `stability/run_metadata.json` | Metadata/Report Diff | `ee6a4c0c68adc80975df8e24d1a3ae5397460d88b11f920e25691e6a074ed001` | `e2266b6604f975e4429bf54a16feb35445ad30a70352b6812fbe2149e226e99b` |
| `stability/stability_pair_level.csv` | Identical | `4276aad7f01eed5dfb53bb8dad26b7abdef5d9b4a8cd003fc073a714fb9f3054` | `4276aad7f01eed5dfb53bb8dad26b7abdef5d9b4a8cd003fc073a714fb9f3054` |
| `stability/stability_summary.csv` | Identical | `067aeb4058f4168b4f723651b2dad5cd8f050308405f5fbc5ccc4cb87dbea604` | `067aeb4058f4168b4f723651b2dad5cd8f050308405f5fbc5ccc4cb87dbea604` |
| `stability/stage6_report.md` | Metadata/Report Diff | `521c35599bda57a1334423e2d07d4dfc02931a9d3c8c7c8d971882cae5bd0b5e` | `d0bb94ad73e98013c0bcd48b411ccd0a7cd38a4af9f3f5e4b40cd46dff817d98` |
| `template_sensitivity/analysis/analysis_report.md` | Metadata/Report Diff | `7a2e7a4f47b0ae24e830acfe81c79d7a31072e2898fc0f5ce8aa8e112ab39b1f` | `6350452ad222522186bf42500ae8b284e4c52de814c035dfe4306e77a19510a3` |
| `template_sensitivity/analysis/combined_pair_level_results.csv` | Numerical/Figure Diff | `6324ac9448bcae58497454fcae649d18a048fc594f835978c60adea244984b4d` | `5caff0aa742f8aac23629bb1ad8a326d8e3615142caaf3999f15491c4a8355f5` |
| `template_sensitivity/analysis/correlation_results.csv` | Numerical/Figure Diff | `769630ba04151f451da2d996cf2d1f64ae3567233a2103f44d55b41718070290` | `7fd9bd88fa0be89d6ca9fe3edbac24470baa323ae333e7c00b1456b1bd951556` |
| `template_sensitivity/analysis/descriptive_statistics.csv` | Numerical/Figure Diff | `b51c86a10c431719237981cb32eb6e0ccbd1dffb7a23cc9fa78ec4377a337e9f` | `9e2887e58151cdb1d1c019a865b72294dab49d68446cd3bbd1e3cdb5b690aecc` |
| `template_sensitivity/analysis/figures/fig1_delta_meanlp_by_track.png` | Identical | `0cf5bf7e33a368750ca3e7f0ae5f8474c252e25bf51faf857eb9a890a16a40a7` | `0cf5bf7e33a368750ca3e7f0ae5f8474c252e25bf51faf857eb9a890a16a40a7` |
| `template_sensitivity/analysis/figures/fig2_token_delta_vs_meanlp.png` | Numerical/Figure Diff | `00ef24f8c1567bf6a3ed18a98304aea63b92b610106ddf9b8fe31935da4b8fb8` | `136b712e23321b104ce32e1dac983e9a3a011772f2aba907372a918c54495ea3` |
| `template_sensitivity/analysis/figures/fig3_target_token_delta_vs_meanlp.png` | Numerical/Figure Diff | `09ebbb5a4f9d4d983f0176a265d421dea8094409e73b047bd6f9f26a80ab1858` | `12923c7239d4a3b33098b41d070620577d77746d2bc61e01ce592baa7aa5d771` |
| `template_sensitivity/analysis/figures/fig4_model_comparison_scatter.png` | Numerical/Figure Diff | `940a6bdc540df41ee3dd1dca617d9d71605448c1fdb2c7fac5f033b0492fc683` | `e1c018e9a927d267fb754842c3a5c570bbc6dc6cbcf35404d3c72c8319d8c9ff` |
| `template_sensitivity/analysis/figures/fig5_direction_agreement.png` | Identical | `7e87d41db3a3e3d4df251215c76a5929edfa66adfc9a45c8ad68472eab48a195` | `7e87d41db3a3e3d4df251215c76a5929edfa66adfc9a45c8ad68472eab48a195` |
| `template_sensitivity/analysis/model_comparison.csv` | Numerical/Figure Diff | `00fa33f14398f0300f86e04bbc823b0609873c05e8f434610cf14a61135fe7a2` | `4645639b29783f855def5be974ee637d9a4ee7a7f93cd8c2cbcb5f8eb0094125` |
| `template_sensitivity/analysis/run_metadata.json` | Metadata/Report Diff | `d9d871c6006d65ef657ee176f523f881cfa76f48eaf14f842102942fc231a7d0` | `0bce2bb7104085a5dbcbca6f3820ffdd9646330cd8a3876f61d87bcbdb018242` |
| `template_sensitivity/scoring/checkpoint.json` | Numerical/Figure Diff | `f1da72599674aab192c7e20f858542e3eaa1ad39713462a914b4085dafa929da` | `2e8fae327151e4774ce55126ad5b28b8dfded84f824a3ce9a423d8b0353db2a1` |
| `template_sensitivity/scoring/pll_scoring_results.csv` | Numerical/Figure Diff | `ec73ecabbe3fd4f28f74580887475abde2cf34fdbfe1e6f40a1fe91ea26b0779` | `bff68c9eb5b5e53bf74f494a0df2497433d884a0f83b4370467579f13093881b` |
| `template_sensitivity/scoring/run_metadata.json` | Metadata/Report Diff | `38e29141eda7236a240e5316054d6caa6c00d932f2f7a5cf1204e03b7672257a` | `2275c4d481a1a0a4cf6de2aae345cfa22eb8afed4484e173e9aaceaefb410a37` |
| `template_sensitivity/scoring/summary.md` | Metadata/Report Diff | `c5c3d532a84c894fda36379d758f23aa97e64b536bb0e6be71d0501f7c864a62` | `8cbeaa203218afc688bc752b19a729fe85084f0d6095336b4d44921cf7eac2f9` |
| `template_sensitivity/tokenization/run_metadata.json` | Metadata/Report Diff | `a78604969923a6bd7e2ca3d15da8d532d095d0dcc0ce55cb635c1f06d28041f1` | `e9ff294e1865fd0539a319c03573433b5448c20790ddb2eb9458e0a9bbe8b6c9` |
| `template_sensitivity/tokenization/summary.md` | Metadata/Report Diff | `306c6f155509b048a3537987cdd50792047b2664e8a39f6b0f900b888382994d` | `f7de72b2b29b4a24394d199fc96ddd25e59e40a7d59a206a83d4964c6beb8a1e` |
| `template_sensitivity/tokenization/tokenization_results.csv` | Identical | `fd75d8579842b400c808c7d5cc23ce20433163c0beb635096b192a5b19f22bca` | `fd75d8579842b400c808c7d5cc23ce20433163c0beb635096b192a5b19f22bca` |
| `tokenization/run_metadata.json` | Metadata/Report Diff | `cf77413c1102469d67a157c89357380e7b6031f0630c758c89f6241d3b78a5ed` | `2c64ade08788dca1ecce6dcce04f606f48a831ae867551d10a0522f0050e8324` |
| `tokenization/summary.md` | Metadata/Report Diff | `87817066e8a0e07e73f3726b77869f8fafa3970651fea716f0cca7be7b043b6b` | `a6b0ef53406ec4a8df80cab413425bcee354475946a94862794686f513fa86a1` |
| `tokenization/tokenization_results.csv` | Identical | `32a068fd193d1857daff32c36e013702170d0460cda64a2924e1c9f30498b000` | `32a068fd193d1857daff32c36e013702170d0460cda64a2924e1c9f30498b000` |
